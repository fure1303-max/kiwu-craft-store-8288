import React, { useState } from 'react';
import type { CheckoutForm, OrderLineItem, OrderRecord, PricingSummary } from '../types';
import { formatCents, validateCheckoutForm } from '../store/pricing';

interface CheckoutModalProps {
  open: boolean;
  lines: OrderLineItem[];
  pricing: PricingSummary;
  confirmedOrder: OrderRecord | null;
  onClose: () => void;
  onSubmitOrder: (form: CheckoutForm) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  open,
  lines,
  pricing,
  confirmedOrder,
  onClose,
  onSubmitOrder,
}) => {
  const [form, setForm] = useState<CheckoutForm>({
    recipientName: '',
    phone: '',
    address: '',
    note: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateCheckoutForm(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    onSubmitOrder(form);
  };

  return (
    <div
      className="overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="模拟结账"
      data-testid="checkout-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="checkout-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)' }}>
            {confirmedOrder ? '订单已确认' : '确认收货与模拟结账'}
          </h2>
          <button type="button" className="reset-link-btn" onClick={onClose}>
            关闭
          </button>
        </div>

        {confirmedOrder ? (
          <div data-testid="order-confirmation">
            <div
              style={{
                padding: '16px 18px',
                borderRadius: 'var(--radius-md)',
                background: '#e9f5ef',
                color: 'var(--status-success)',
                marginBottom: 18,
              }}
            >
              <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>感谢您的订购，器物即将打包发运</div>
              <div style={{ marginTop: 4, fontFamily: 'var(--font-mono)', fontSize: '0.9rem' }}>
                订单编号：<strong data-testid="confirmed-order-number">{confirmedOrder.orderNumber}</strong>
              </div>
            </div>

            <div
              style={{
                padding: '14px 16px',
                background: 'var(--bg-canvas)',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-subtle)',
                fontSize: '0.86rem',
                marginBottom: 16,
              }}
            >
              <div>
                <strong>收件人：</strong>
                {confirmedOrder.customer.recipientName}（{confirmedOrder.customer.phone}）
              </div>
              <div style={{ marginTop: 4 }}>
                <strong>收货地址：</strong>
                {confirmedOrder.customer.address}
              </div>
              {confirmedOrder.customer.note && (
                <div style={{ marginTop: 4 }}>
                  <strong>备注：</strong>
                  {confirmedOrder.customer.note}
                </div>
              )}
            </div>

            <div style={{ marginBottom: 16 }}>
              {confirmedOrder.items.map((it) => (
                <div
                  key={it.skuId}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 0',
                    borderBottom: '1px solid var(--border-subtle)',
                    fontSize: '0.86rem',
                  }}
                >
                  <span>
                    {it.productName}（{it.colorName} · {it.size}）× {it.quantity}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{formatCents(it.lineTotalCents)}</span>
                </div>
              ))}
            </div>

            <div className="price-row">
              <span>商品小计</span>
              <span>{formatCents(confirmedOrder.pricing.subtotalCents)}</span>
            </div>
            <div className="price-row">
              <span>优惠减免</span>
              <span>
                {confirmedOrder.pricing.discountCents > 0
                  ? `-${formatCents(confirmedOrder.pricing.discountCents)}`
                  : '¥0.00'}
              </span>
            </div>
            <div className="price-row">
              <span>包装与运费</span>
              <span>{formatCents(confirmedOrder.pricing.shippingCents)}</span>
            </div>
            <div className="price-row total">
              <span>实付总额</span>
              <span data-testid="confirmed-order-total">{formatCents(confirmedOrder.pricing.totalCents)}</span>
            </div>

            <button
              type="button"
              className="btn-primary"
              style={{ width: '100%', marginTop: 18 }}
              onClick={onClose}
            >
              返回器物社首页
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="recipientName">收件人姓名 *</label>
              <input
                id="recipientName"
                data-testid="checkout-name"
                value={form.recipientName}
                placeholder="至少 2 个字，如：林清晏"
                onChange={(e) => setForm({ ...form, recipientName: e.target.value })}
              />
              {errors.recipientName && (
                <div className="field-error" data-testid="err-name">
                  {errors.recipientName}
                </div>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="phone">联系电话 *</label>
              <input
                id="phone"
                data-testid="checkout-phone"
                value={form.phone}
                placeholder="11 位中国大陆手机号，如：13800138000"
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              {errors.phone && (
                <div className="field-error" data-testid="err-phone">
                  {errors.phone}
                </div>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="address">收货地址 *</label>
              <input
                id="address"
                data-testid="checkout-address"
                value={form.address}
                placeholder="省市区及详细街道门牌（至少 8 个字）"
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
              {errors.address && (
                <div className="field-error" data-testid="err-address">
                  {errors.address}
                </div>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="note">订单备注（选填）</label>
              <textarea
                id="note"
                rows={2}
                data-testid="checkout-note"
                value={form.note}
                placeholder="例如：礼盒包装、周末派送等"
                onChange={(e) => setForm({ ...form, note: e.target.value })}
              />
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radius-sm)',
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
                marginBottom: 16,
              }}
            >
              <div style={{ fontWeight: 600, fontSize: '0.86rem', marginBottom: 8 }}>
                商品明细（共 {pricing.itemCount} 件）
              </div>
              {lines.map((l) => (
                <div key={l.skuId} className="price-row" style={{ fontSize: '0.82rem' }}>
                  <span>
                    {l.productName}（{l.colorName}）× {l.quantity}
                  </span>
                  <span>{formatCents(l.lineTotalCents)}</span>
                </div>
              ))}
              <div className="price-row total">
                <span>应付总额（含运费 {formatCents(pricing.shippingCents)}）</span>
                <span>{formatCents(pricing.totalCents)}</span>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              style={{ width: '100%' }}
              data-testid="submit-order-btn"
            >
              提交模拟订单（{formatCents(pricing.totalCents)}）
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
