import type {
  CartItem,
  CheckoutForm,
  CouponCode,
  FilterState,
  OrderLineItem,
  PricingSummary,
  Product,
  Sku,
} from '../types';

export const FREE_SHIPPING_THRESHOLD_CENTS = 30000; // ¥300.00
export const SHIPPING_FEE_CENTS = 1800; // ¥18.00
export const WELCOME30_MIN_CENTS = 26000; // ¥260.00
export const WELCOME30_DISCOUNT_CENTS = 3000; // ¥30.00

export function formatCents(cents: number): string {
  const safe = Math.round(cents);
  const sign = safe < 0 ? '-' : '';
  const abs = Math.abs(safe);
  const yuan = Math.floor(abs / 100);
  const fen = abs % 100;
  return `${sign}¥${yuan}.${fen.toString().padStart(2, '0')}`;
}

export function findProductAndSku(
  products: Product[],
  productId: string,
  skuId: string,
): { product: Product; sku: Sku } | null {
  const product = products.find((p) => p.id === productId);
  if (!product) return null;
  const sku = product.skus.find((s) => s.skuId === skuId);
  if (!sku) return null;
  return { product, sku };
}

export function getProductDisplayPriceCents(product: Product): number {
  const inStock = product.skus.filter((s) => s.stock > 0);
  const pool = inStock.length > 0 ? inStock : product.skus;
  return Math.min(...pool.map((s) => s.priceCents));
}

export function isProductInStock(product: Product): boolean {
  return product.skus.some((s) => s.stock > 0);
}

export function getFirstAvailableSku(product: Product): Sku | null {
  return product.skus.find((s) => s.stock > 0) ?? null;
}

export function validateCoupon(
  rawCode: string,
  subtotalCents: number,
  currentCoupon: CouponCode | null,
): {
  ok: boolean;
  code: CouponCode | null;
  message: string;
  switchedFrom?: CouponCode | null;
} {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return { ok: false, code: currentCoupon, message: '请输入优惠码（如 CRAFT10 或 WELCOME30）' };
  }
  if (normalized === 'CRAFT10') {
    const switchedFrom = currentCoupon && currentCoupon !== 'CRAFT10' ? currentCoupon : null;
    return {
      ok: true,
      code: 'CRAFT10',
      switchedFrom,
      message: switchedFrom
        ? `已切换为优惠码 CRAFT10（全单 9 折），原优惠码 ${switchedFrom} 已自动替换`
        : '已应用优惠码 CRAFT10（全单 9 折）',
    };
  }
  if (normalized === 'WELCOME30') {
    if (subtotalCents < WELCOME30_MIN_CENTS) {
      const diff = WELCOME30_MIN_CENTS - subtotalCents;
      return {
        ok: false,
        code: currentCoupon,
        message: `优惠码 WELCOME30 需商品小计满 ¥260.00，当前还差 ${formatCents(diff)}`,
      };
    }
    const switchedFrom = currentCoupon && currentCoupon !== 'WELCOME30' ? currentCoupon : null;
    return {
      ok: true,
      code: 'WELCOME30',
      switchedFrom,
      message: switchedFrom
        ? `已切换为优惠码 WELCOME30（满 ¥260 减 ¥30），原优惠码 ${switchedFrom} 已自动替换`
        : '已应用优惠码 WELCOME30（立减 ¥30.00）',
    };
  }
  return {
    ok: false,
    code: currentCoupon,
    message: `优惠码「${rawCode.trim()}」无效，请核对后重试`,
  };
}

export function calculatePricing(
  cart: CartItem[],
  products: Product[],
  coupon: CouponCode | null,
): PricingSummary {
  let itemCount = 0;
  let subtotalCents = 0;

  for (const item of cart) {
    if (item.quantity <= 0) continue;
    const found = findProductAndSku(products, item.productId, item.skuId);
    if (!found) continue;
    const qty = Math.min(item.quantity, Math.max(0, found.sku.stock));
    if (qty <= 0) continue;
    itemCount += qty;
    subtotalCents += found.sku.priceCents * qty;
  }

  if (itemCount === 0 || subtotalCents === 0) {
    return {
      itemCount: 0,
      subtotalCents: 0,
      discountCents: 0,
      afterDiscountCents: 0,
      shippingCents: 0,
      totalCents: 0,
      freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
      amountToFreeShippingCents: FREE_SHIPPING_THRESHOLD_CENTS,
      freeShippingProgress: 0,
      appliedCoupon: null,
    };
  }

  let appliedCoupon: CouponCode | null = coupon;
  let discountCents = 0;

  if (appliedCoupon === 'CRAFT10') {
    discountCents = Math.round(subtotalCents * 0.1);
  } else if (appliedCoupon === 'WELCOME30') {
    if (subtotalCents >= WELCOME30_MIN_CENTS) {
      discountCents = Math.min(WELCOME30_DISCOUNT_CENTS, subtotalCents);
    } else {
      appliedCoupon = null;
      discountCents = 0;
    }
  }

  const afterDiscountCents = Math.max(0, subtotalCents - discountCents);
  const shippingCents =
    afterDiscountCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : SHIPPING_FEE_CENTS;
  const totalCents = afterDiscountCents + shippingCents;
  const amountToFreeShippingCents = Math.max(
    0,
    FREE_SHIPPING_THRESHOLD_CENTS - afterDiscountCents,
  );
  const freeShippingProgress = Math.min(
    100,
    Math.round((afterDiscountCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100),
  );

  return {
    itemCount,
    subtotalCents,
    discountCents,
    afterDiscountCents,
    shippingCents,
    totalCents,
    freeShippingThresholdCents: FREE_SHIPPING_THRESHOLD_CENTS,
    amountToFreeShippingCents,
    freeShippingProgress,
    appliedCoupon,
  };
}

export function addToCartWithStockCheck(
  cart: CartItem[],
  products: Product[],
  productId: string,
  skuId: string,
  addQty: number,
): { cart: CartItem[]; ok: boolean; message: string } {
  const found = findProductAndSku(products, productId, skuId);
  if (!found) {
    return { cart, ok: false, message: '未找到对应商品规格' };
  }
  if (found.sku.stock <= 0) {
    return { cart, ok: false, message: `${found.product.name}（${found.sku.colorName}）已售罄，暂时缺货` };
  }
  const safeAdd = Math.max(1, Math.floor(addQty));
  const existing = cart.find((c) => c.productId === productId && c.skuId === skuId);
  const currentQty = existing ? existing.quantity : 0;

  if (currentQty + safeAdd > found.sku.stock) {
    const remaining = Math.max(0, found.sku.stock - currentQty);
    return {
      cart,
      ok: false,
      message:
        remaining > 0
          ? `库存仅剩 ${found.sku.stock} 件（购物袋已有 ${currentQty} 件），最多还可加购 ${remaining} 件`
          : `已达库存上限（共 ${found.sku.stock} 件），无法继续增加`,
    };
  }

  const nextCart = existing
    ? cart.map((c) =>
        c.productId === productId && c.skuId === skuId
          ? { ...c, quantity: c.quantity + safeAdd }
          : c,
      )
    : [...cart, { productId, skuId, quantity: safeAdd }];

  return {
    cart: nextCart,
    ok: true,
    message: `已加入购物袋：${found.product.name}（${found.sku.colorName} × ${safeAdd}）`,
  };
}

export function updateCartQuantityWithStockCheck(
  cart: CartItem[],
  products: Product[],
  productId: string,
  skuId: string,
  nextQty: number,
): { cart: CartItem[]; ok: boolean; message: string } {
  if (nextQty <= 0) {
    return {
      cart: cart.filter((c) => !(c.productId === productId && c.skuId === skuId)),
      ok: true,
      message: '已从购物袋移除该商品',
    };
  }
  const found = findProductAndSku(products, productId, skuId);
  if (!found) {
    return { cart, ok: false, message: '未找到对应商品规格' };
  }
  if (nextQty > found.sku.stock) {
    return {
      cart,
      ok: false,
      message: `库存上限为 ${found.sku.stock} 件，无法继续增加`,
    };
  }
  return {
    cart: cart.map((c) =>
      c.productId === productId && c.skuId === skuId ? { ...c, quantity: nextQty } : c,
    ),
    ok: true,
    message: '已更新数量',
  };
}

export function filterAndSortProducts(products: Product[], filters: FilterState): Product[] {
  const kw = filters.keyword.trim().toLowerCase();

  const filtered = products.filter((p) => {
    if (filters.category !== '全部' && p.category !== filters.category) return false;
    if (filters.material !== '全部' && p.material !== filters.material) return false;
    if (filters.inStockOnly && !isProductInStock(p)) return false;

    const minPrice = getProductDisplayPriceCents(p);
    if (filters.priceRange === 'under150' && minPrice >= 15000) return false;
    if (filters.priceRange === '150to300' && (minPrice < 15000 || minPrice > 30000)) return false;
    if (filters.priceRange === 'over300' && minPrice <= 30000) return false;

    if (kw) {
      const hay = `${p.name} ${p.subtitle} ${p.category} ${p.material} ${p.skus
        .map((s) => `${s.colorName} ${s.size}`)
        .join(' ')}`.toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (filters.sortBy) {
    case 'price_asc':
      sorted.sort((a, b) => getProductDisplayPriceCents(a) - getProductDisplayPriceCents(b));
      break;
    case 'price_desc':
      sorted.sort((a, b) => getProductDisplayPriceCents(b) - getProductDisplayPriceCents(a));
      break;
    case 'sales_desc':
      sorted.sort((a, b) => b.salesCount - a.salesCount);
      break;
    case 'rating_desc':
      sorted.sort((a, b) => b.rating - a.rating || b.salesCount - a.salesCount);
      break;
    case 'featured':
    default:
      sorted.sort((a, b) => Number(b.featured) - Number(a.featured) || b.salesCount - a.salesCount);
      break;
  }
  return sorted;
}

export function validateCheckoutForm(form: CheckoutForm): Record<string, string> {
  const errors: Record<string, string> = {};
  if (form.recipientName.trim().length < 2) {
    errors.recipientName = '请输入至少 2 个字的收件人姓名';
  }
  if (!/^1\d{10}$/.test(form.phone.trim())) {
    errors.phone = '请输入 11 位有效中国大陆手机号';
  }
  if (form.address.trim().length < 8) {
    errors.address = '请输入至少 8 个字的详细收货地址';
  }
  return errors;
}

export function buildOrderLineItems(cart: CartItem[], products: Product[]): OrderLineItem[] {
  const lines: OrderLineItem[] = [];
  for (const item of cart) {
    const found = findProductAndSku(products, item.productId, item.skuId);
    if (!found || item.quantity <= 0) continue;
    lines.push({
      productId: found.product.id,
      productName: found.product.name,
      skuId: found.sku.skuId,
      colorName: found.sku.colorName,
      size: found.sku.size,
      unitPriceCents: found.sku.priceCents,
      quantity: item.quantity,
      lineTotalCents: found.sku.priceCents * item.quantity,
      image: found.sku.image,
    });
  }
  return lines;
}

export function generateOrderNumber(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = String(Math.floor(1000 + Math.random() * 9000));
  return `KW-${y}${m}${d}-${suffix}`;
}
