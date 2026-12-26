import React from 'react';
import type { Product } from '../types';
import { formatCents, getFirstAvailableSku, getProductDisplayPriceCents } from '../store/pricing';

interface WishlistDrawerProps {
  open: boolean;
  wishlistIds: string[];
  products: Product[];
  onClose: () => void;
  onRemove: (productId: string) => void;
  onMoveToCart: (product: Product) => void;
  onOpenProduct: (product: Product) => void;
}

export const WishlistDrawer: React.FC<WishlistDrawerProps> = ({
  open,
  wishlistIds,
  products,
  onClose,
  onRemove,
  onMoveToCart,
  onOpenProduct,
}) => {
  if (!open) return null;

  const savedProducts = wishlistIds
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <div
      className="overlay-backdrop drawer-mode"
      role="dialog"
      aria-modal="true"
      aria-label="愿望清单"
      data-testid="wishlist-drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="drawer-panel">
        <div className="drawer-header">
          <h2>愿望清单（{savedProducts.length}）</h2>
          <button
            type="button"
            className="reset-link-btn"
            data-testid="close-wishlist-drawer"
            onClick={onClose}
          >
            关闭
          </button>
        </div>

        <div className="drawer-body">
          {savedProducts.length === 0 ? (
            <div className="empty-state" style={{ padding: '36px 16px' }}>
              <p style={{ margin: '0 0 12px', color: 'var(--text-secondary)' }}>
                尚未收藏心仪器物，点击商品卡片右上角心形即可保存
              </p>
              <button type="button" className="btn-secondary" onClick={onClose}>
                浏览器物
              </button>
            </div>
          ) : (
            savedProducts.map((product) => {
              const availSku = getFirstAvailableSku(product);
              return (
                <div className="cart-line" key={product.id} data-testid={`wishlist-item-${product.id}`}>
                  <img
                    src={`/${product.defaultImage}`}
                    alt={product.name}
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      onClose();
                      onOpenProduct(product);
                    }}
                  />
                  <div className="cart-line-info">
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{product.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '2px 0 6px' }}>
                      {product.category} · {product.material}
                    </div>
                    <div className="price-text" style={{ fontSize: '0.92rem', marginBottom: 8 }}>
                      {formatCents(getProductDisplayPriceCents(product))} 起
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ height: 32, padding: '0 12px', fontSize: '0.78rem' }}
                        disabled={!availSku}
                        data-testid={`wishlist-to-cart-${product.id}`}
                        onClick={() => onMoveToCart(product)}
                      >
                        {availSku ? '一键加入购物袋' : '已全部售罄'}
                      </button>
                      <button
                        type="button"
                        className="reset-link-btn"
                        data-testid={`wishlist-remove-${product.id}`}
                        onClick={() => onRemove(product.id)}
                      >
                        移除
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
