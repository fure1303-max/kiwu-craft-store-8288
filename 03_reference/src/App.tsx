import { useEffect, useMemo, useRef, useState } from 'react';
import productsData from './data/products_24.json';
import type {
  CartItem,
  Category,
  CheckoutForm,
  CouponCode,
  FilterState,
  Material,
  OrderRecord,
  PriceRange,
  Product,
  SortOption,
} from './types';
import {
  addToCartWithStockCheck,
  buildOrderLineItems,
  calculatePricing,
  filterAndSortProducts,
  formatCents,
  generateOrderNumber,
  getFirstAvailableSku,
  getProductDisplayPriceCents,
  isProductInStock,
  updateCartQuantityWithStockCheck,
  validateCoupon,
} from './store/pricing';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { WishlistDrawer } from './components/WishlistDrawer';
import { CheckoutModal } from './components/CheckoutModal';

const PRODUCTS = productsData as Product[];
const CATEGORIES: Category[] = ['全部', '茶器', '餐具', '花器', '香器', '家居织物'];
const MATERIALS: Material[] = ['全部', '粗陶', '白瓷', '青瓷', '胡桃木', '天然亚麻'];

const DEFAULT_FILTERS: FilterState = {
  category: '全部',
  material: '全部',
  priceRange: 'all',
  keyword: '',
  inStockOnly: false,
  sortBy: 'featured',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [cart, setCart] = useState<CartItem[]>(() => readStorage<CartItem[]>('kiwu_cart_v1', []));
  const [coupon, setCoupon] = useState<CouponCode | null>(() =>
    readStorage<CouponCode | null>('kiwu_coupon_v1', null),
  );
  const [wishlist, setWishlist] = useState<string[]>(() =>
    readStorage<string[]>('kiwu_wishlist_v1', []),
  );
  const [orders, setOrders] = useState<OrderRecord[]>(() =>
    readStorage<OrderRecord[]>('kiwu_orders_v1', []),
  );

  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [toast, setToast] = useState<string>('');
  const toastTimer = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2800);
  };

  useEffect(() => {
    try {
      localStorage.setItem('kiwu_cart_v1', JSON.stringify(cart));
    } catch {
      /* ignore quota error */
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('kiwu_coupon_v1', JSON.stringify(coupon));
    } catch {
      /* ignore */
    }
  }, [coupon]);

  useEffect(() => {
    try {
      localStorage.setItem('kiwu_wishlist_v1', JSON.stringify(wishlist));
    } catch {
      /* ignore */
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem('kiwu_orders_v1', JSON.stringify(orders));
    } catch {
      /* ignore */
    }
  }, [orders]);

  // Body scroll lock whenever any drawer or modal is open
  const anyOverlayOpen = Boolean(selectedProduct) || cartOpen || wishlistOpen || checkoutOpen;
  useEffect(() => {
    document.body.style.overflow = anyOverlayOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [anyOverlayOpen]);

  const visibleProducts = useMemo(() => filterAndSortProducts(PRODUCTS, filters), [filters]);
  const pricing = useMemo(() => calculatePricing(cart, PRODUCTS, coupon), [cart, coupon]);
  const heroFeatured = useMemo(() => PRODUCTS.filter((p) => p.featured).slice(0, 3), []);

  // Keep coupon synced if subtotal dropped below WELCOME30 threshold
  useEffect(() => {
    if (coupon === 'WELCOME30' && pricing.appliedCoupon === null && cart.length > 0) {
      setCoupon(null);
      setCouponFeedback({
        ok: false,
        text: '商品小计已低于 ¥260.00，优惠码 WELCOME30 已自动失效',
      });
    }
  }, [coupon, pricing.appliedCoupon, cart.length]);

  const handleAddToCart = (productId: string, skuId: string, qty: number): boolean => {
    const res = addToCartWithStockCheck(cart, PRODUCTS, productId, skuId, qty);
    if (res.ok) {
      setCart(res.cart);
    }
    showToast(res.message);
    return res.ok;
  };

  const handleUpdateQty = (productId: string, skuId: string, nextQty: number) => {
    const res = updateCartQuantityWithStockCheck(cart, PRODUCTS, productId, skuId, nextQty);
    if (res.ok) {
      setCart(res.cart);
    } else {
      showToast(res.message);
    }
  };

  const handleApplyCoupon = (rawCode: string) => {
    const res = validateCoupon(rawCode, pricing.subtotalCents, coupon);
    setCouponFeedback({ ok: res.ok, text: res.message });
    if (res.ok && res.code) {
      setCoupon(res.code);
    }
  };

  const handleRemoveCoupon = () => {
    setCoupon(null);
    setCouponFeedback({ ok: true, text: '已移除优惠码' });
  };

  const handleToggleWishlist = (productId: string) => {
    const exists = wishlist.includes(productId);
    const next = exists ? wishlist.filter((id) => id !== productId) : [...wishlist, productId];
    setWishlist(next);
    showToast(exists ? '已从愿望清单移除' : '已加入愿望清单');
  };

  const handleMoveWishlistToCart = (product: Product) => {
    const avail = getFirstAvailableSku(product);
    if (!avail) {
      showToast(`${product.name} 当前全部规格售罄`);
      return;
    }
    handleAddToCart(product.id, avail.skuId, 1);
  };

  const handleSubmitOrder = (form: CheckoutForm) => {
    const order: OrderRecord = {
      orderNumber: generateOrderNumber(),
      createdAt: new Date().toISOString(),
      customer: form,
      items: buildOrderLineItems(cart, PRODUCTS),
      pricing,
    };
    setOrders((prev) => [order, ...prev].slice(0, 10));
    setConfirmedOrder(order);
    setCart([]);
    setCoupon(null);
    setCouponFeedback(null);
    showToast(`下单成功：${order.orderNumber}`);
  };

  const scrollToFilters = () => {
    document.getElementById('catalog-filters')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="top">
      <header className="site-header">
        <div className="container header-inner">
          <button
            type="button"
            className="brand-mark"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <span className="brand-zh">器物社</span>
            <span className="brand-en">KIWU CRAFT STORE</span>
          </button>

          <div className="header-search">
            <input
              type="search"
              placeholder="搜索器物名称、釉色、材质..."
              aria-label="搜索商品"
              data-testid="search-input"
              value={filters.keyword}
              onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
            />
            {filters.keyword && (
              <button
                type="button"
                className="search-clear-btn"
                aria-label="清除关键词"
                onClick={() => setFilters({ ...filters, keyword: '' })}
              >
                ×
              </button>
            )}
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="icon-pill-btn"
              data-testid="open-wishlist-btn"
              onClick={() => setWishlistOpen(true)}
            >
              <span>♡ 收藏</span>
              <span className="badge-count" data-testid="wishlist-badge">
                {wishlist.length}
              </span>
            </button>
            <button
              type="button"
              className="icon-pill-btn primary"
              data-testid="open-cart-btn"
              onClick={() => setCartOpen(true)}
            >
              <span>购物袋</span>
              <span className="badge-count" data-testid="cart-badge">
                {pricing.itemCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <section className="hero-section">
          <div className="hero-card">
            <div>
              <span className="hero-eyebrow">2026 WINTER KILN COLLECTION</span>
              <h1 className="hero-title">手造器物 · 日用之美</h1>
              <p className="hero-desc">
                精选 24 款独立陶艺与木作工坊原创器物——从 1300℃ 柴烧建盏、景德镇青瓷急须到北美黑胡桃餐盘与法国雨露亚麻茶席，让日常饮食与茶事回归温润秩序。
              </p>
              <div className="hero-cta-row">
                <button type="button" className="btn-primary" onClick={scrollToFilters}>
                  浏览全部 24 款器物
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setFilters({ ...DEFAULT_FILTERS, category: '茶器' });
                    scrollToFilters();
                  }}
                >
                  探索茶器专场
                </button>
              </div>
              <div className="hero-perks">
                <span>✓ 满 ¥300 免运费</span>
                <span>✓ 优惠码 CRAFT10 享 9 折</span>
                <span>✓ 优惠码 WELCOME30 满 ¥260 减 ¥30</span>
                <span>✓ 破损包赔 · 48h 发出</span>
              </div>
            </div>

            <div className="hero-showcase" aria-label="当季精选">
              {heroFeatured.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className="hero-tile"
                  onClick={() => setSelectedProduct(p)}
                >
                  <img src={`/${p.defaultImage}`} alt={p.name} />
                  <div className="hero-tile-caption">{p.name}</div>
                  <div className="hero-tile-price">{formatCents(getProductDisplayPriceCents(p))}</div>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section id="catalog-filters" className="filter-section" aria-label="商品筛选与排序">
          <div className="filter-panel">
            <div className="category-tabs" role="tablist" aria-label="类目筛选">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={filters.category === cat}
                  data-testid={`cat-pill-${cat}`}
                  className={`cat-pill ${filters.category === cat ? 'active' : ''}`}
                  onClick={() => setFilters({ ...filters, category: cat })}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="filter-controls-row">
              <div className="filter-selects">
                <select
                  aria-label="材质筛选"
                  className="filter-select"
                  data-testid="material-select"
                  value={filters.material}
                  onChange={(e) => setFilters({ ...filters, material: e.target.value as Material })}
                >
                  {MATERIALS.map((mat) => (
                    <option key={mat} value={mat}>
                      材质：{mat}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="价格区间筛选"
                  className="filter-select"
                  data-testid="price-select"
                  value={filters.priceRange}
                  onChange={(e) =>
                    setFilters({ ...filters, priceRange: e.target.value as PriceRange })
                  }
                >
                  <option value="all">价格：全部</option>
                  <option value="under150">¥150 以下</option>
                  <option value="150to300">¥150 – ¥300</option>
                  <option value="over300">¥300 以上</option>
                </select>

                <select
                  aria-label="排序方式"
                  className="filter-select"
                  data-testid="sort-select"
                  value={filters.sortBy}
                  onChange={(e) => setFilters({ ...filters, sortBy: e.target.value as SortOption })}
                >
                  <option value="featured">推荐排序</option>
                  <option value="price_asc">价格从低到高</option>
                  <option value="price_desc">价格从高到低</option>
                  <option value="sales_desc">销量优先</option>
                  <option value="rating_desc">评分最高</option>
                </select>

                <label className="stock-toggle">
                  <input
                    type="checkbox"
                    data-testid="instock-checkbox"
                    checked={filters.inStockOnly}
                    onChange={(e) => setFilters({ ...filters, inStockOnly: e.target.checked })}
                  />
                  <span>仅看有货</span>
                </label>
              </div>

              <div className="filter-meta">
                <span data-testid="result-count">共找到 {visibleProducts.length} 款器物</span>
                <button
                  type="button"
                  className="reset-link-btn"
                  data-testid="reset-filters-btn"
                  onClick={() => setFilters(DEFAULT_FILTERS)}
                >
                  重置筛选
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="catalog-section" aria-label="商品列表">
          {visibleProducts.length === 0 ? (
            <div className="empty-state" data-testid="empty-catalog">
              <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)' }}>
                没有找到符合当前筛选条件的器物，试试放宽筛选或重置条件。
              </p>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                重置全部筛选
              </button>
            </div>
          ) : (
            <div className="product-grid" data-testid="product-grid">
              {visibleProducts.map((product) => {
                const inStock = isProductInStock(product);
                const wishlisted = wishlist.includes(product.id);
                const minPrice = getProductDisplayPriceCents(product);
                return (
                  <article
                    key={product.id}
                    className="product-card"
                    data-testid={`product-card-${product.id}`}
                    data-price-cents={minPrice}
                  >
                    <div className="card-media" onClick={() => setSelectedProduct(product)}>
                      <img src={`/${product.defaultImage}`} alt={product.name} />
                      <div className="card-tag-row">
                        <span className="tag-chip">{product.category}</span>
                        {!inStock && <span className="tag-chip soldout">已售罄</span>}
                      </div>
                      <button
                        type="button"
                        className={`wishlist-heart-btn ${wishlisted ? 'active' : ''}`}
                        aria-label={wishlisted ? `取消收藏 ${product.name}` : `收藏 ${product.name}`}
                        data-testid={`wishlist-toggle-${product.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleWishlist(product.id);
                        }}
                      >
                        {wishlisted ? '♥' : '♡'}
                      </button>
                    </div>

                    <div className="card-body">
                      <h3 className="card-title" onClick={() => setSelectedProduct(product)}>
                        {product.name}
                      </h3>
                      <p className="card-subtitle">{product.subtitle}</p>
                      <div className="card-swatches">
                        {product.skus.map((sku) => (
                          <span
                            key={sku.skuId}
                            className="swatch-dot"
                            title={`${sku.colorName} (${sku.size})`}
                            style={{ backgroundColor: sku.colorHex }}
                          />
                        ))}
                        <span className="swatch-label">
                          {product.material} · {product.skus.length} 规格
                        </span>
                      </div>
                      <div className="card-footer">
                        <span className="price-text">{formatCents(minPrice)}</span>
                        <span className="rating-text">
                          ★ {product.rating.toFixed(1)} · 售 {product.salesCount}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="card-action-btn"
                        data-testid={`open-detail-${product.id}`}
                        onClick={() => setSelectedProduct(product)}
                      >
                        {inStock ? '选择规格 / 详情' : '查看详情（缺货）'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <footer className="site-footer">
        <div className="container" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <strong>器物社 · Kiwu Craft Store</strong> — 手工陶瓷、木作与自然织物买手独立站（纯原创脱敏演示站点）
          </div>
          <div>
            {orders.length > 0 ? `最近模拟订单：${orders[0].orderNumber}` : '满 ¥300 免运费 · MIT 开源授权'}
          </div>
        </div>
      </footer>

      <nav className="mobile-bottom-nav" aria-label="移动端底部导航" data-testid="mobile-bottom-nav">
        <button
          type="button"
          className="mobile-nav-btn"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        >
          <span>首页</span>
        </button>
        <button type="button" className="mobile-nav-btn" onClick={scrollToFilters}>
          <span>筛选</span>
        </button>
        <button
          type="button"
          className="mobile-nav-btn"
          data-testid="mobile-wishlist-btn"
          onClick={() => setWishlistOpen(true)}
        >
          <span>
            收藏 <strong>({wishlist.length})</strong>
          </span>
        </button>
        <button
          type="button"
          className="mobile-nav-btn"
          data-testid="mobile-cart-btn"
          onClick={() => setCartOpen(true)}
        >
          <span>
            购物袋 <strong>({pricing.itemCount})</strong>
          </span>
        </button>
      </nav>

      <ProductModal
        product={selectedProduct}
        isWishlisted={selectedProduct ? wishlist.includes(selectedProduct.id) : false}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        onToggleWishlist={handleToggleWishlist}
      />

      <CartDrawer
        open={cartOpen}
        cart={cart}
        products={PRODUCTS}
        pricing={pricing}
        couponFeedback={couponFeedback}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onApplyCoupon={handleApplyCoupon}
        onRemoveCoupon={handleRemoveCoupon}
        onCheckout={() => {
          setCartOpen(false);
          setConfirmedOrder(null);
          setCheckoutOpen(true);
        }}
      />

      <WishlistDrawer
        open={wishlistOpen}
        wishlistIds={wishlist}
        products={PRODUCTS}
        onClose={() => setWishlistOpen(false)}
        onRemove={handleToggleWishlist}
        onMoveToCart={handleMoveWishlistToCart}
        onOpenProduct={(p) => setSelectedProduct(p)}
      />

      <CheckoutModal
        open={checkoutOpen}
        lines={buildOrderLineItems(cart, PRODUCTS)}
        pricing={pricing}
        confirmedOrder={confirmedOrder}
        onClose={() => {
          setCheckoutOpen(false);
          setConfirmedOrder(null);
        }}
        onSubmitOrder={handleSubmitOrder}
      />

      {toast && (
        <div className="toast-banner" role="status" data-testid="toast-banner">
          {toast}
        </div>
      )}
    </div>
  );
}
