import React, { useState } from 'react';
import type { CartItem, CouponCode, PricingSummary, Product } from '../types';
import { findProductAndSku, formatCents } from '../store/pricing';

interface CartDrawerProps {
  open: boolean;
  cart: CartItem[];
  products: Product[];
  pricing: PricingSummary;
  couponFeedback: { ok: boolean; text: string } | null;
  onClose: () => void;
  onUpdateQty: (productId: string, skuId: string, nextQty: number) => void;
  onApplyCoupon: (rawCode: string) => void;
  onRemoveCoupon: () => void;
  onCheckout: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  cart,
  products,
  pricing,
  couponFeedback,
  onClose,
  onUpdateQty,
  onApplyCoupon,
  onRemoveCoupon,
  onCheckout,
}) => {
  const [couponInput, setCouponInput] = useState('');

  if (!open) return null;

  return (
    <div
      className="overlay-backdrop drawer-mode"
      role="dialog"
      aria-modal="true"
      aria-label="购物袋"
      data-testid="cart-drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel">
        <div className="drawer-header">
          <h2>购物袋（{pricing.itemCount}）</h2>
          <button
            type="button"
            className="reset-link-btn"
            aria-label="关闭购物袋"
            data-testid="close-cart-drawer"
            onClick={onClose}
          >
            关闭
          </button>
        </div>

        <div className="drawer-body">
          <div className="shipping-meter" data-testid="shipping-meter">
            {pricing.itemCount === 0 ? (
              <span>满 ¥300.00 免 ¥18.00 包装运费</span>
            ) : pricing.shippingCents === 0 ? (
              <strong style={{ color: 'var(--status-success)' }}>
                已享满 ¥300.00 免运费礼遇（省 ¥18.00）
              </strong>
            ) : (
              <span>
                折后再购{' '}
                <strong style={{ color: 'var(--accent-terracotta)' }}>
                  {formatCents(pricing.amountToFreeShippingCents)}
                </strong>{' '}
                即可免 ¥18.00 运费
              </span>
            )}
            <div className="shipping-bar-track">
              <div
                className="shipping-bar-fill"
                style={{ width: `${pricing.freeShippingProgress}%` }}
              />
            </div>
          </div>

          {cart.length === 0 ? (
            <div className="empty-state" style={{ padding: '36px 16px' }}>
              <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)' }}>购物袋还是空的</p>
              <button type="button" className="btn-secondary" onClick={onClose}>
                继续挑选器物
              </button>
            </div>
          ) : (
            cart.map((item) => {
              const found = findProductAndSku(products, item.productId, item.skuId);
              if (!found) return null;
              return (
                <div className="cart-line" key={item.skuId} data-testid={`cart-line-${item.skuId}`}>
                  <img src={`/${found.sku.image}`} alt={found.product.name} />
                  <div className="cart-line-info">
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{found.product.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '2px 0 8px' }}>
                      {found.sku.colorName} · {found.sku.size}（余 {found.sku.stock} 件）
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <div className="qty-stepper" style={{ height: 30 }}>
                        <button
                          type="button"
                          aria-label="减少数量"
                          data-testid={`cart-dec-${item.skuId}`}
                          onClick={() => onUpdateQty(item.productId, item.skuId, item.quantity - 1)}
                        >
                          −
                        </button>
                        <span data-testid={`cart-qty-${item.skuId}`}>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label="增加数量"
                          data-testid={`cart-inc-${item.skuId}`}
                          onClick={() => onUpdateQty(item.productId, item.skuId, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span className="price-text" style={{ fontSize: '0.92rem' }}>
                          {formatCents(found.sku.priceCents * item.quantity)}
                        </span>
                        <button
                          type="button"
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--text-secondary)',
                            fontSize: '0.78rem',
                            textDecoration: 'underline',
                          }}
                          onClick={() => onUpdateQty(item.productId, item.skuId, 0)}
                        >
                          移除
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="drawer-footer">
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: 6 }}>
            可用优惠码（互斥，单笔仅生效一张）：<code>CRAFT10</code>（9折） /{' '}
            <code>WELCOME30</code>（满¥260减¥30）
          </div>
          <div className="coupon-box">
            <input
              type="text"
              placeholder="输入优惠码，如 CRAFT10"
              value={couponInput}
              data-testid="coupon-input"
              onChange={(e) => setCouponInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') onApplyCoupon(couponInput);
              }}
            />
            <button
              type="button"
              className="btn-secondary"
              style={{ height: 36, padding: '0 14px' }}
              data-testid="apply-coupon-btn"
              disabled={cart.length === 0}
              onClick={() => onApplyCoupon(couponInput)}
            >
              应用
            </button>
          </div>

          {pricing.appliedCoupon && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                borderRadius: 6,
                background: '#e9f5ef',
                color: 'var(--status-success)',
                fontSize: '0.8rem',
                marginBottom: 8,
              }}
              data-testid="active-coupon-pill"
            >
              <span>已生效优惠码：{pricing.appliedCoupon as CouponCode}</span>
              <button
                type="button"
                data-testid="remove-coupon-btn"
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--status-success)',
                  fontWeight: 700,
                }}
                onClick={onRemoveCoupon}
              >
                移除
              </button>
            </div>
          )}

          {couponFeedback && (
            <div
              className={`coupon-feedback ${couponFeedback.ok ? 'ok' : 'err'}`}
              data-testid="coupon-feedback"
            >
              {couponFeedback.text}
            </div>
          )}

          <div className="price-row">
            <span>商品小计</span>
            <span data-testid="cart-subtotal">{formatCents(pricing.subtotalCents)}</span>
          </div>
          <div className="price-row">
            <span>优惠减免</span>
            <span data-testid="cart-discount">
              {pricing.discountCents > 0 ? `-${formatCents(pricing.discountCents)}` : '¥0.00'}
            </span>
          </div>
          <div className="price-row">
            <span>包装与运费</span>
            <span data-testid="cart-shipping">
              {pricing.shippingCents === 0 ? '¥0.00（免邮）' : formatCents(pricing.shippingCents)}
            </span>
          </div>
          <div className="price-row total">
            <span>应付总额</span>
            <span data-testid="cart-total">{formatCents(pricing.totalCents)}</span>
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', marginTop: 12 }}
            disabled={cart.length === 0}
            data-testid="proceed-checkout-btn"
            onClick={onCheckout}
          >
            去结算（{formatCents(pricing.totalCents)}）
          </button>
        </div>
      </div>
    </div>
  );
};
