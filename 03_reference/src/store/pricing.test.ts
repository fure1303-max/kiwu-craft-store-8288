import { describe, expect, it } from 'vitest';
import productsData from '../data/products_24.json';
import type { Product } from '../types';
import {
  addToCartWithStockCheck,
  calculatePricing,
  filterAndSortProducts,
  formatCents,
  FREE_SHIPPING_THRESHOLD_CENTS,
  SHIPPING_FEE_CENTS,
  updateCartQuantityWithStockCheck,
  validateCheckoutForm,
  validateCoupon,
} from './pricing';

const products = productsData as Product[];

describe('Kiwu Craft Store pricing, stock & filter engine', () => {
  it('loads all 24 original products cleanly', () => {
    expect(products).toHaveLength(24);
    const totalSkus = products.reduce((sum, p) => sum + p.skus.length, 0);
    expect(totalSkus).toBeGreaterThanOrEqual(48);
  });

  it('computes exact integer-cents pricing with free-shipping threshold boundary', () => {
    // kw-01 KW01-OB-120 = 19800 cents -> under 30000 => shipping 1800
    const under = calculatePricing([{ productId: 'kw-01', skuId: 'KW01-OB-120', quantity: 1 }], products, null);
    expect(under.subtotalCents).toBe(19800);
    expect(under.discountCents).toBe(0);
    expect(under.shippingCents).toBe(SHIPPING_FEE_CENTS);
    expect(under.totalCents).toBe(21600);
    expect(under.amountToFreeShippingCents).toBe(FREE_SHIPPING_THRESHOLD_CENTS - 19800);

    // 2 * 19800 = 39600 >= 30000 => free shipping (0)
    const over = calculatePricing([{ productId: 'kw-01', skuId: 'KW01-OB-120', quantity: 2 }], products, null);
    expect(over.subtotalCents).toBe(39600);
    expect(over.shippingCents).toBe(0);
    expect(over.totalCents).toBe(39600);
    expect(over.amountToFreeShippingCents).toBe(0);
  });

  it('enforces exact boundary: 29999 cents after discount pays shipping, 30000 cents is free', () => {
    const synthetic: Product[] = [
      {
        ...products[0],
        id: 'syn-1',
        skus: [{ skuId: 'S-29999', colorName: 'A', colorHex: '#000', size: 'M', priceCents: 29999, stock: 5, image: '' }],
      },
      {
        ...products[0],
        id: 'syn-2',
        skus: [{ skuId: 'S-30000', colorName: 'B', colorHex: '#000', size: 'M', priceCents: 30000, stock: 5, image: '' }],
      },
    ];
    const p1 = calculatePricing([{ productId: 'syn-1', skuId: 'S-29999', quantity: 1 }], synthetic, null);
    expect(p1.shippingCents).toBe(1800);
    expect(p1.totalCents).toBe(31799);

    const p2 = calculatePricing([{ productId: 'syn-2', skuId: 'S-30000', quantity: 1 }], synthetic, null);
    expect(p2.shippingCents).toBe(0);
    expect(p2.totalCents).toBe(30000);
  });

  it('validates CRAFT10, WELCOME30 threshold, mutual exclusion, and invalid codes', () => {
    // CRAFT10 case-insensitive
    const c1 = validateCoupon(' craft10 ', 19800, null);
    expect(c1.ok).toBe(true);
    expect(c1.code).toBe('CRAFT10');

    // WELCOME30 rejected under 26000
    const wFail = validateCoupon('WELCOME30', 19800, 'CRAFT10');
    expect(wFail.ok).toBe(false);
    expect(wFail.code).toBe('CRAFT10');
    expect(wFail.message).toContain('¥62.00');

    // WELCOME30 accepted at >= 26000 and replaces CRAFT10 (mutual exclusion)
    const wOk = validateCoupon('welcome30', 32800, 'CRAFT10');
    expect(wOk.ok).toBe(true);
    expect(wOk.code).toBe('WELCOME30');
    expect(wOk.switchedFrom).toBe('CRAFT10');

    // Invalid code rejected
    const bad = validateCoupon('FAKE999', 32800, 'WELCOME30');
    expect(bad.ok).toBe(false);
    expect(bad.code).toBe('WELCOME30');

    // Pricing with CRAFT10 drops 32800 -> discount 3280 -> after 29520 (< 30000) -> shipping 1800!
    const withCraft10 = calculatePricing([{ productId: 'kw-02', skuId: 'KW02-CL-180', quantity: 1 }], products, 'CRAFT10');
    expect(withCraft10.subtotalCents).toBe(32800);
    expect(withCraft10.discountCents).toBe(3280);
    expect(withCraft10.afterDiscountCents).toBe(29520);
    expect(withCraft10.shippingCents).toBe(1800);
    expect(withCraft10.totalCents).toBe(31320);

    // Pricing with WELCOME30 on 32800 -> discount 3000 -> after 29800 (< 30000) -> shipping 1800
    const withW30 = calculatePricing([{ productId: 'kw-02', skuId: 'KW02-CL-180', quantity: 1 }], products, 'WELCOME30');
    expect(withW30.discountCents).toBe(3000);
    expect(withW30.afterDiscountCents).toBe(29800);
    expect(withW30.shippingCents).toBe(1800);
    expect(withW30.totalCents).toBe(31600);
  });

  it('blocks sold-out SKU addition and enforces stock ceiling', () => {
    // Sold-out SKU KW01-SN-150 (stock=0)
    const soldOut = addToCartWithStockCheck([], products, 'kw-01', 'KW01-SN-150', 1);
    expect(soldOut.ok).toBe(false);
    expect(soldOut.cart).toHaveLength(0);

    // Low-stock SKU KW12-BK-1600 (stock=2)
    const add2 = addToCartWithStockCheck([], products, 'kw-12', 'KW12-BK-1600', 2);
    expect(add2.ok).toBe(true);
    const overAdd = addToCartWithStockCheck(add2.cart, products, 'kw-12', 'KW12-BK-1600', 1);
    expect(overAdd.ok).toBe(false);
    expect(overAdd.cart[0].quantity).toBe(2);

    const overUpdate = updateCartQuantityWithStockCheck(add2.cart, products, 'kw-12', 'KW12-BK-1600', 3);
    expect(overUpdate.ok).toBe(false);
    expect(overUpdate.cart[0].quantity).toBe(2);
  });

  it('filters by multi-dimensional AND criteria and sorts deterministically', () => {
    const res = filterAndSortProducts(products, {
      category: '茶器',
      material: '粗陶',
      priceRange: 'under150',
      keyword: '',
      inStockOnly: true,
      sortBy: 'price_asc',
    });
    expect(res.length).toBeGreaterThanOrEqual(2);
    for (let i = 1; i < res.length; i++) {
      expect(res[i - 1].category).toBe('茶器');
      expect(res[i - 1].material).toBe('粗陶');
    }

    // inStockOnly hides kw-24 (all SKUs sold out)
    const inStock = filterAndSortProducts(products, {
      category: '全部',
      material: '全部',
      priceRange: 'all',
      keyword: '',
      inStockOnly: true,
      sortBy: 'featured',
    });
    expect(inStock.some((p) => p.id === 'kw-24')).toBe(false);
    expect(inStock).toHaveLength(23);
  });

  it('validates checkout form fields and formats cents cleanly', () => {
    expect(formatCents(0)).toBe('¥0.00');
    expect(formatCents(19805)).toBe('¥198.05');

    const bad = validateCheckoutForm({ recipientName: '张', phone: '12345', address: '北京', note: '' });
    expect(Object.keys(bad)).toEqual(['recipientName', 'phone', 'address']);

    const good = validateCheckoutForm({
      recipientName: '林清晏',
      phone: '13800138000',
      address: '浙江省杭州市西湖区南山路 188 号',
      note: '易碎品请加厚包装',
    });
    expect(Object.keys(good)).toHaveLength(0);
  });
});
