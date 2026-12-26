export type Category = '全部' | '茶器' | '餐具' | '花器' | '香器' | '家居织物';
export type Material = '全部' | '粗陶' | '白瓷' | '青瓷' | '胡桃木' | '天然亚麻';
export type PriceRange = 'all' | 'under150' | '150to300' | 'over300';
export type SortOption = 'featured' | 'price_asc' | 'price_desc' | 'sales_desc' | 'rating_desc';
export type CouponCode = 'CRAFT10' | 'WELCOME30';

export interface Sku {
  skuId: string;
  colorName: string;
  colorHex: string;
  size: string;
  priceCents: number;
  stock: number;
  image: string;
}

export interface ProductReview {
  author: string;
  rating: number;
  date: string;
  comment: string;
}

export interface Product {
  id: string;
  name: string;
  subtitle: string;
  category: Exclude<Category, '全部'>;
  material: Exclude<Material, '全部'>;
  rating: number;
  salesCount: number;
  featured: boolean;
  craftNotes: string;
  careGuide: string;
  defaultImage: string;
  skus: Sku[];
  reviews: ProductReview[];
}

export interface CartItem {
  productId: string;
  skuId: string;
  quantity: number;
}

export interface FilterState {
  category: Category;
  material: Material;
  priceRange: PriceRange;
  keyword: string;
  inStockOnly: boolean;
  sortBy: SortOption;
}

export interface PricingSummary {
  itemCount: number;
  subtotalCents: number;
  discountCents: number;
  afterDiscountCents: number;
  shippingCents: number;
  totalCents: number;
  freeShippingThresholdCents: number;
  amountToFreeShippingCents: number;
  freeShippingProgress: number;
  appliedCoupon: CouponCode | null;
}

export interface CheckoutForm {
  recipientName: string;
  phone: string;
  address: string;
  note: string;
}

export interface OrderLineItem {
  productId: string;
  productName: string;
  skuId: string;
  colorName: string;
  size: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  image: string;
}

export interface OrderRecord {
  orderNumber: string;
  createdAt: string;
  customer: CheckoutForm;
  items: OrderLineItem[];
  pricing: PricingSummary;
}
