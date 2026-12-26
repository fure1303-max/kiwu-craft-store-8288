import React, { useEffect, useState } from 'react';
import type { Product } from '../types';
import { formatCents } from '../store/pricing';

interface ProductModalProps {
  product: Product | null;
  isWishlisted: boolean;
  onClose: () => void;
  onAddToCart: (productId: string, skuId: string, qty: number) => boolean;
  onToggleWishlist: (productId: string) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  isWishlisted,
  onClose,
  onAddToCart,
  onToggleWishlist,
}) => {
  const [selectedSkuId, setSelectedSkuId] = useState<string>('');
  const [qty, setQty] = useState<number>(1);
  const [stockHint, setStockHint] = useState<string>('');

  useEffect(() => {
    if (product) {
      const firstAvail = product.skus.find((s) => s.stock > 0) ?? product.skus[0];
      setSelectedSkuId(firstAvail.skuId);
      setQty(1);
      setStockHint('');
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const activeSku = product.skus.find((s) => s.skuId === selectedSkuId) ?? product.skus[0];
  const isSoldOut = activeSku.stock <= 0;

  const handleSelectSku = (skuId: string) => {
    setSelectedSkuId(skuId);
    setQty(1);
    setStockHint('');
  };

  const handleStep = (delta: number) => {
    const next = qty + delta;
    if (next < 1) return;
    if (next > activeSku.stock) {
      setStockHint(`该规格当前库存上限为 ${activeSku.stock} 件`);
      return;
    }
    setStockHint('');
    setQty(next);
  };

  return (
    <div
      className="overlay-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      data-testid="product-modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <button
          type="button"
          className="modal-close-btn"
          aria-label="关闭商品详情"
          data-testid="close-product-modal"
          onClick={onClose}
        >
          ×
        </button>
        <div className="product-modal-grid">
          <div>
            <div className="modal-gallery-main">
              <img src={`/${activeSku.image}`} alt={`${product.name} - ${activeSku.colorName}`} data-testid="modal-main-image" />
            </div>
            <div className="modal-thumbs" aria-label="规格图集">
              {product.skus.map((sku) => (
                <button
                  key={sku.skuId}
                  type="button"
                  className={`thumb-btn ${sku.skuId === activeSku.skuId ? 'active' : ''}`}
                  aria-label={`预览 ${sku.colorName}`}
                  onClick={() => handleSelectSku(sku.skuId)}
                >
                  <img src={`/${sku.image}`} alt={sku.colorName} />
                </button>
              ))}
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
              <span className="tag-chip">{product.category}</span>
              <span className="tag-chip">{product.material}</span>
              <span className="tag-chip">★ {product.rating.toFixed(1)} · 已售 {product.salesCount}</span>
            </div>
            <h2 style={{ margin: '0 0 6px', fontFamily: 'var(--font-serif)', fontSize: '1.5rem' }}>
              {product.name}
            </h2>
            <p style={{ margin: '0 0 14px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {product.subtitle}
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <span className="price-text" style={{ fontSize: '1.5rem' }} data-testid="modal-sku-price">
                {formatCents(activeSku.priceCents)}
              </span>
              {isSoldOut ? (
                <span className="stock-badge empty" data-testid="modal-stock-status">
                  暂时缺货（已售罄）
                </span>
              ) : activeSku.stock <= 5 ? (
                <span className="stock-badge low" data-testid="modal-stock-status">
                  仅剩 {activeSku.stock} 件
                </span>
              ) : (
                <span className="stock-badge ok" data-testid="modal-stock-status">
                  现货充足（余 {activeSku.stock} 件）
                </span>
              )}
            </div>

            <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>选择釉色与规格：</div>
            <div className="sku-list" role="radiogroup" aria-label="商品规格">
              {product.skus.map((sku) => (
                <button
                  key={sku.skuId}
                  type="button"
                  data-testid={`sku-option-${sku.skuId}`}
                  className={`sku-option-btn ${sku.skuId === activeSku.skuId ? 'active' : ''} ${
                    sku.stock === 0 ? 'out-of-stock' : ''
                  }`}
                  onClick={() => handleSelectSku(sku.skuId)}
                >
                  <span className="swatch-dot" style={{ backgroundColor: sku.colorHex }} />
                  <span>
                    {sku.colorName} · {sku.size}
                    {sku.stock === 0 ? '（缺货）' : ''}
                  </span>
                </button>
              ))}
            </div>

            <div className="modal-buy-row">
              <div className="qty-stepper" aria-label="数量选择">
                <button type="button" onClick={() => handleStep(-1)} disabled={isSoldOut || qty <= 1}>
                  −
                </button>
                <span data-testid="modal-qty-value">{qty}</span>
                <button
                  type="button"
                  data-testid="modal-qty-plus"
                  onClick={() => handleStep(1)}
                  disabled={isSoldOut}
                >
                  +
                </button>
              </div>
              <button
                type="button"
                className="btn-primary"
                style={{ flex: 1 }}
                disabled={isSoldOut}
                data-testid="modal-add-to-cart"
                onClick={() => {
                  const added = onAddToCart(product.id, activeSku.skuId, qty);
                  if (added) setStockHint('');
                }}
              >
                {isSoldOut ? '已售罄 · 暂时缺货' : '加入购物袋'}
              </button>
              <button
                type="button"
                className="btn-secondary"
                data-testid="modal-wishlist-toggle"
                onClick={() => onToggleWishlist(product.id)}
              >
                {isWishlisted ? '♥ 已收藏' : '♡ 收藏'}
              </button>
            </div>

            {stockHint && (
              <div style={{ color: 'var(--status-error)', fontSize: '0.82rem', marginBottom: 8 }}>
                {stockHint}
              </div>
            )}

            <div
              style={{
                background: 'var(--bg-canvas)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                padding: '12px 14px',
                fontSize: '0.83rem',
                color: 'var(--text-secondary)',
              }}
            >
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>工艺说明：</strong>
                {product.craftNotes}
              </div>
              <div style={{ marginTop: 6 }}>
                <strong style={{ color: 'var(--text-primary)' }}>养护建议：</strong>
                {product.careGuide}
              </div>
            </div>

            <div className="reviews-box">
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 6 }}>
                买家实拍与评价（{product.reviews.length}）
              </div>
              {product.reviews.map((rev, i) => (
                <div className="review-item" key={i}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                    <strong>{rev.author}</strong>
                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.76rem' }}>
                      {'★'.repeat(rev.rating)} · {rev.date}
                    </span>
                  </div>
                  <div style={{ color: 'var(--text-secondary)' }}>{rev.comment}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
