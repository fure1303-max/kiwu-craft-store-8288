import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(REPO_ROOT, '03_reference', 'dist');
const EVIDENCE_DIR = path.join(REPO_ROOT, 'evidence');
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

// Resolve playwright either from local node_modules, parent workspace tools, or NODE_PATH
function loadPlaywright() {
  const candidates = [
    path.join(REPO_ROOT, '04_rubric', 'package.json'),
    path.join(REPO_ROOT, '03_reference', 'package.json'),
    'D:\\Gemini\\make money\\tools\\pw\\package.json',
  ];
  for (const pkg of candidates) {
    if (fs.existsSync(pkg)) {
      try {
        const req = createRequire(pkg);
        return req('playwright');
      } catch {
        // continue
      }
    }
  }
  const req = createRequire(import.meta.url);
  return req('playwright');
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
};

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0];
      const safePath = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(rootDir, safePath === '/' || safePath === '\\' ? 'index.html' : safePath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        filePath = path.join(rootDir, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function parseRgb(str) {
  const m = str.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!m) return [0, 0, 0];
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function relLuminance([r, g, b]) {
  const s = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
}

function contrastRatio(rgb1, rgb2) {
  const l1 = relLuminance(rgb1);
  const l2 = relLuminance(rgb2);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

const results = [];
function record(id, passed, detail) {
  results.push({ id, passed: Boolean(passed), detail });
  console.log(`[${passed ? 'PASS' : 'FAIL'}] ${id}: ${detail}`);
}

async function main() {
  if (!fs.existsSync(path.join(DIST_DIR, 'index.html'))) {
    console.error(`Build artifact not found at ${DIST_DIR}. Run "npm --prefix 03_reference run build" first.`);
    process.exit(1);
  }

  const { chromium } = loadPlaywright();
  const { server, url } = await startStaticServer(DIST_DIR);
  const browser = await chromium.launch({ headless: true });

  const consoleErrors = [];
  const pageErrors = [];

  try {
    // 1. Desktop 1440x900
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktopCtx.newPage();
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    page.on('pageerror', (e) => pageErrors.push(String(e)));

    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('[data-testid="product-grid"]');

    // Q-01: 24 products
    const cardCount = await page.locator('.product-card').count();
    record('Q-01', cardCount === 24, `renderedCardCount=${cardCount}`);

    // V-01: Desktop zero horizontal overflow
    const desktopOverflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    record(
      'V-01',
      desktopOverflow.scrollWidth <= desktopOverflow.innerWidth,
      `scrollWidth=${desktopOverflow.scrollWidth} <= innerWidth=${desktopOverflow.innerWidth}`,
    );

    // V-03: Zero broken images (scroll to trigger lazy load)
    await page.evaluate(async () => {
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise((r) => setTimeout(r, 250));
      window.scrollTo(0, 0);
    });
    await page.waitForTimeout(250);
    const imgAudit = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll('img'));
      const broken = imgs.filter((im) => !im.complete || im.naturalWidth === 0).map((im) => im.src);
      return { total: imgs.length, broken };
    });
    record('V-03', imgAudit.broken.length === 0 && imgAudit.total >= 24, `totalImgs=${imgAudit.total}, broken=${imgAudit.broken.length}`);

    // V-04: WCAG contrast >= 4.5
    const colors = await page.evaluate(() => {
      const bodyCs = getComputedStyle(document.body);
      const btn = document.querySelector('.btn-primary');
      const btnCs = getComputedStyle(btn);
      return {
        bodyFg: bodyCs.color,
        bodyBg: bodyCs.backgroundColor,
        btnFg: btnCs.color,
        btnBg: btnCs.backgroundColor,
      };
    });
    const bodyContrast = contrastRatio(parseRgb(colors.bodyFg), parseRgb(colors.bodyBg));
    const btnContrast = contrastRatio(parseRgb(colors.btnFg), parseRgb(colors.btnBg));
    record(
      'V-04',
      bodyContrast >= 4.5 && btnContrast >= 4.5,
      `bodyContrast=${bodyContrast.toFixed(2)}:1, primaryBtnContrast=${btnContrast.toFixed(2)}:1`,
    );

    // V-05 (part 1): Desktop 4 cols & zero card overlap
    const desktopGeom = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.product-card')).map((el) => el.getBoundingClientRect());
      const firstRowTop = cards[0]?.top ?? 0;
      const cols = cards.filter((r) => Math.abs(r.top - firstRowTop) < 5).length;
      let overlaps = 0;
      for (let i = 0; i < cards.length; i++) {
        for (let j = i + 1; j < cards.length; j++) {
          const a = cards[i], b = cards[j];
          const x = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
          const y = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
          if (x > 1 && y > 1) overlaps++;
        }
      }
      return { cols, overlaps };
    });

    // V-07 (part 1): Mobile nav hidden on desktop
    const mobileNavOnDesktop = await page.locator('[data-testid="mobile-bottom-nav"]').isVisible();

    // Screenshot 1: Desktop Storefront
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '01_desktop_storefront.png'), fullPage: false });

    // Q-05: Filter latency < 100ms
    const filterStart = await page.evaluate(() => performance.now());
    await page.click('[data-testid="cat-pill-茶器"]');
    await page.waitForFunction(() => document.querySelectorAll('.product-card').length === 7);
    const filterLatency = (await page.evaluate(() => performance.now())) - filterStart;
    record('Q-05', filterLatency < 100, `filterLatencyMs=${filterLatency.toFixed(2)}ms`);

    // F-01: Multi-dimensional AND filter (茶器 + 粗陶 + under150)
    await page.selectOption('[data-testid="material-select"]', '粗陶');
    await page.selectOption('[data-testid="price-select"]', 'under150');
    const andCount = await page.locator('.product-card').count();
    record('F-01', andCount === 2, `AND filter (茶器+粗陶+under150) matched ${andCount} products`);

    // F-02: Reset -> 24, then inStockOnly -> 23 (hides kw-24)
    await page.click('[data-testid="reset-filters-btn"]');
    const afterReset = await page.locator('.product-card').count();
    await page.check('[data-testid="instock-checkbox"]');
    const inStockCount = await page.locator('.product-card').count();
    const hasKw24 = (await page.locator('[data-testid="product-card-kw-24"]').count()) > 0;
    await page.click('[data-testid="reset-filters-btn"]');
    record('F-02', afterReset === 24 && inStockCount === 23 && !hasKw24, `inStock=${inStockCount}, kw24Hidden=${!hasKw24}, reset=${afterReset}`);

    // F-03: Price sort ascending & descending monotonicity
    await page.selectOption('[data-testid="sort-select"]', 'price_asc');
    const ascPrices = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.product-card')).map((el) => Number(el.getAttribute('data-price-cents'))),
    );
    await page.selectOption('[data-testid="sort-select"]', 'price_desc');
    const descPrices = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.product-card')).map((el) => Number(el.getAttribute('data-price-cents'))),
    );
    const ascOk = ascPrices.every((v, i) => i === 0 || ascPrices[i - 1] <= v);
    const descOk = descPrices.every((v, i) => i === 0 || descPrices[i - 1] >= v);
    await page.click('[data-testid="reset-filters-btn"]');
    record('F-03', ascOk && descOk, `ascMonotonic=${ascOk} (${ascPrices[0]}..${ascPrices.at(-1)}), descMonotonic=${descOk}`);

    // F-04 & F-05: Product modal SKU switching & sold-out SKU disabled
    await page.click('[data-testid="open-detail-kw-01"]');
    await page.waitForSelector('[data-testid="product-modal"]');
    const img1 = await page.getAttribute('[data-testid="modal-main-image"]', 'src');
    const price1 = await page.textContent('[data-testid="modal-sku-price"]');
    await page.click('[data-testid="sku-option-KW01-AG-120"]');
    const img2 = await page.getAttribute('[data-testid="modal-main-image"]', 'src');
    const price2 = await page.textContent('[data-testid="modal-sku-price"]');
    record('F-04', img1 !== img2 && price1 !== price2, `img:${img1}->${img2}, price:${price1}->${price2}`);

    await page.click('[data-testid="sku-option-KW01-SN-150"]');
    const soldOutText = await page.textContent('[data-testid="modal-stock-status"]');
    const addDisabled = await page.isDisabled('[data-testid="modal-add-to-cart"]');
    record('F-05', (soldOutText || '').includes('缺货') && addDisabled, `badge="${soldOutText}", disabled=${addDisabled}`);

    // Switch back to KW01-OB-120 (¥198.00, stock 14) and add 1
    await page.click('[data-testid="sku-option-KW01-OB-120"]');
    await page.click('[data-testid="modal-add-to-cart"]');
    await page.click('[data-testid="close-product-modal"]');

    // F-06: Over-stock ceiling test on low-stock SKU KW12-BK-1600 (stock=2)
    await page.click('[data-testid="open-detail-kw-12"]');
    await page.click('[data-testid="sku-option-KW12-BK-1600"]');
    await page.click('[data-testid="modal-qty-plus"]'); // qty=2
    await page.click('[data-testid="modal-qty-plus"]'); // blocked at 2
    const qtyVal = await page.textContent('[data-testid="modal-qty-value"]');
    await page.click('[data-testid="modal-add-to-cart"]'); // adds 2 (reaches ceiling)
    await page.click('[data-testid="modal-add-to-cart"]'); // second attempt blocked!
    const toastMsg = await page.textContent('[data-testid="toast-banner"]');
    await page.click('[data-testid="close-product-modal"]');
    record('F-06', qtyVal === '2' && (toastMsg || '').includes('库存上限'), `cappedQty=${qtyVal}, toast="${toastMsg}"`);

    // F-09: Wishlist toggle + persistence + move to cart + sold-out disabled
    await page.click('[data-testid="wishlist-toggle-kw-03"]');
    await page.click('[data-testid="wishlist-toggle-kw-24"]');
    const wlBadgeBefore = await page.textContent('[data-testid="wishlist-badge"]');

    // Open cart drawer -> V-06, F-07, F-08, Q-02, Q-03, Q-04
    await page.click('[data-testid="open-cart-btn"]');
    await page.waitForSelector('[data-testid="cart-drawer"]');
    const bodyOverflow = await page.evaluate(() => getComputedStyle(document.body).overflow);
    record('V-06', bodyOverflow === 'hidden', `bodyOverflow="${bodyOverflow}"`);

    // Remove KW12-BK-1600 to test under-threshold WELCOME30 on single ¥198 item first
    await page.click('[data-testid="cart-dec-KW12-BK-1600"]');
    await page.click('[data-testid="cart-dec-KW12-BK-1600"]');
    // Now cart has 1x KW01-OB-120 = ¥198.00 (< ¥260, < ¥300 -> shipping ¥18.00)
    const shipUnder = await page.textContent('[data-testid="cart-shipping"]');

    // F-07: Invalid coupon rejected, then CRAFT10 accepted
    await page.fill('[data-testid="coupon-input"]', 'INVALID999');
    await page.click('[data-testid="apply-coupon-btn"]');
    const invalidMsg = await page.textContent('[data-testid="coupon-feedback"]');
    const totalAfterInvalid = await page.textContent('[data-testid="cart-total"]');

    await page.fill('[data-testid="coupon-input"]', 'craft10');
    await page.click('[data-testid="apply-coupon-btn"]');
    const discCraft10 = await page.textContent('[data-testid="cart-discount"]');
    const totalCraft10 = await page.textContent('[data-testid="cart-total"]');
    // 19800 - 1980 = 17820 + 1800 shipping = 19620 -> ¥196.20
    record(
      'F-07',
      (invalidMsg || '').includes('无效') && totalAfterInvalid === '¥216.00' && discCraft10 === '-¥19.80' && totalCraft10 === '¥196.20',
      `invalid="${invalidMsg}", craft10Discount=${discCraft10}, total=${totalCraft10}`,
    );

    // F-08: WELCOME30 rejected under ¥260 -> increment qty to 2 (¥396.00 >= ¥260 & after ¥30 off = ¥366.00 >= ¥300 free shipping!)
    await page.fill('[data-testid="coupon-input"]', 'WELCOME30');
    await page.click('[data-testid="apply-coupon-btn"]');
    const w30UnderMsg = await page.textContent('[data-testid="coupon-feedback"]');
    await page.click('[data-testid="cart-inc-KW01-OB-120"]'); // 2 x 198 = ¥396.00
    await page.fill('[data-testid="coupon-input"]', 'WELCOME30');
    await page.click('[data-testid="apply-coupon-btn"]');
    const w30SwitchMsg = await page.textContent('[data-testid="coupon-feedback"]');
    const activePill = await page.textContent('[data-testid="active-coupon-pill"]');
    const shipOver = await page.textContent('[data-testid="cart-shipping"]');
    const totalW30 = await page.textContent('[data-testid="cart-total"]');
    // 39600 - 3000 = 36600 >= 30000 -> shipping ¥0.00 -> total ¥366.00

    // Screenshot 2: Cart Drawer with free shipping & WELCOME30 active
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '02_cart_drawer.png'), fullPage: false });

    // Q-02 & Q-03 UI match
    record('Q-02', totalW30 === '¥366.00' && discCraft10 === '-¥19.80', `CRAFT10=-¥19.80->¥196.20; WELCOME30->${totalW30} (0 cent error)`);
    record('Q-03', (shipUnder || '').includes('¥18.00') && (shipOver || '').includes('¥0.00'), `under300="${shipUnder}", over300="${shipOver}"`);

    // Q-04: Reload persistence check (cart + coupon + wishlist)
    await page.reload({ waitUntil: 'networkidle' });
    const cartBadgeAfterReload = await page.textContent('[data-testid="cart-badge"]');
    const wlBadgeAfterReload = await page.textContent('[data-testid="wishlist-badge"]');
    await page.click('[data-testid="open-cart-btn"]');
    const couponAfterReload = await page.textContent('[data-testid="active-coupon-pill"]');
    record(
      'Q-04',
      cartBadgeAfterReload === '2' && (couponAfterReload || '').includes('WELCOME30'),
      `afterReload: cartBadge=${cartBadgeAfterReload}, coupon="${couponAfterReload?.trim()}"`,
    );

    // Finish F-08 removal check then re-apply WELCOME30
    await page.click('[data-testid="remove-coupon-btn"]');
    const pillCountAfterRemove = await page.locator('[data-testid="active-coupon-pill"]').count();
    await page.fill('[data-testid="coupon-input"]', 'WELCOME30');
    await page.click('[data-testid="apply-coupon-btn"]');
    record(
      'F-08',
      (w30UnderMsg || '').includes('还差') && (w30SwitchMsg || '').includes('替换') && (activePill || '').includes('WELCOME30') && pillCountAfterRemove === 0,
      `underRejected=true, mutualSwitch=true, removable=true`,
    );
    await page.click('[data-testid="close-cart-drawer"]');

    // Finish F-09 Wishlist drawer check
    await page.click('[data-testid="open-wishlist-btn"]');
    await page.waitForSelector('[data-testid="wishlist-drawer"]');
    const kw24MoveDisabled = await page.isDisabled('[data-testid="wishlist-to-cart-kw-24"]');
    await page.click('[data-testid="wishlist-to-cart-kw-03"]');
    const cartBadgeAfterWlMove = await page.textContent('[data-testid="cart-badge"]');
    await page.click('[data-testid="close-wishlist-drawer"]');
    record(
      'F-09',
      wlBadgeBefore === '2' && wlBadgeAfterReload === '2' && kw24MoveDisabled && cartBadgeAfterWlMove === '3',
      `wishlistPersisted=${wlBadgeAfterReload}, kw24Disabled=${kw24MoveDisabled}, cartAfterMove=${cartBadgeAfterWlMove}`,
    );

    // F-10: Checkout validation & submission
    await page.click('[data-testid="open-cart-btn"]');
    await page.click('[data-testid="proceed-checkout-btn"]');
    await page.waitForSelector('[data-testid="checkout-modal"]');
    // Try empty submit -> errors shown
    await page.click('[data-testid="submit-order-btn"]');
    const hasNameErr = await page.locator('[data-testid="err-name"]').isVisible();
    const hasPhoneErr = await page.locator('[data-testid="err-phone"]').isVisible();
    const hasAddrErr = await page.locator('[data-testid="err-address"]').isVisible();
    // Fill valid info
    await page.fill('[data-testid="checkout-name"]', '林清晏');
    await page.fill('[data-testid="checkout-phone"]', '13800138000');
    await page.fill('[data-testid="checkout-address"]', '浙江省杭州市西湖区南山路 188 号器物美学馆');
    await page.fill('[data-testid="checkout-note"]', '易碎陶瓷请双层蜂窝纸加固');
    await page.click('[data-testid="submit-order-btn"]');
    await page.waitForSelector('[data-testid="order-confirmation"]');
    const orderNum = (await page.textContent('[data-testid="confirmed-order-number"]'))?.trim() || '';
    const cartBadgeAfterOrder = await page.textContent('[data-testid="cart-badge"]');

    // Screenshot 3: Checkout Confirmation Receipt
    await page.screenshot({ path: path.join(EVIDENCE_DIR, '03_checkout_confirm.png'), fullPage: false });

    record(
      'F-10',
      hasNameErr && hasPhoneErr && hasAddrErr && /^KW-\d{8}-\d{4}$/.test(orderNum) && cartBadgeAfterOrder === '0',
      `validationBlocked=true, orderNumber=${orderNum}, cartCleared=${cartBadgeAfterOrder}`,
    );

    await desktopCtx.close();

    // 2. Mobile 390x844
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mobileCtx.newPage();
    mPage.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(`[mobile] ${m.text()}`);
    });
    mPage.on('pageerror', (e) => pageErrors.push(`[mobile] ${String(e)}`));

    await mPage.goto(url, { waitUntil: 'networkidle' });
    await mPage.waitForSelector('[data-testid="product-grid"]');

    const mobileOverflow = await mPage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    record(
      'V-02',
      mobileOverflow.scrollWidth <= mobileOverflow.innerWidth,
      `mobileScrollWidth=${mobileOverflow.scrollWidth} <= innerWidth=${mobileOverflow.innerWidth}`,
    );

    const mobileGeom = await mPage.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.product-card')).map((el) => el.getBoundingClientRect());
      const firstRowTop = cards[0]?.top ?? 0;
      const cols = cards.filter((r) => Math.abs(r.top - firstRowTop) < 5).length;
      return { cols };
    });
    record(
      'V-05',
      desktopGeom.cols === 4 && mobileGeom.cols === 2 && desktopGeom.overlaps === 0,
      `desktopCols=${desktopGeom.cols}, mobileCols=${mobileGeom.cols}, overlaps=${desktopGeom.overlaps}`,
    );

    const mobileNavOnMobile = await mPage.locator('[data-testid="mobile-bottom-nav"]').isVisible();
    record('V-07', mobileNavOnMobile && !mobileNavOnDesktop, `mobileVisible=${mobileNavOnMobile}, desktopVisible=${mobileNavOnDesktop}`);

    // Screenshot 4: Mobile Storefront
    await mPage.screenshot({ path: path.join(EVIDENCE_DIR, '04_mobile_storefront.png'), fullPage: false });
    await mobileCtx.close();

    // V-08: Zero console/page errors
    record('V-08', consoleErrors.length === 0 && pageErrors.length === 0, `consoleErrors=${consoleErrors.length}, pageErrors=${pageErrors.length}`);

    const summary = {
      timestamp: new Date().toISOString(),
      checked_count: results.length,
      passed_count: results.filter((r) => r.passed).length,
      failed_count: results.filter((r) => !r.passed).length,
      console_errors: consoleErrors,
      page_errors: pageErrors,
      results,
    };
    fs.writeFileSync(path.join(EVIDENCE_DIR, 'playwright_rubric_report.json'), JSON.stringify(summary, null, 2), 'utf-8');
    console.log(`\nPlaywright Rubric Summary: ${summary.passed_count}/${summary.checked_count} PASSED`);
    if (summary.failed_count > 0) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
