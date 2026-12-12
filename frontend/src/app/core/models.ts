/** A seller's near-expiry batch, as returned by GET /api/v1/inventory/batches. */
export interface ProductBatch {
  batch_id: number;
  batch_number: string;
  expires_on: string;
  quantity_available: number;
  /** Postgres numeric columns arrive as strings. */
  unit_price: string | number;
  discount?: string | number | null;
  packaging_unit?: PackagingUnit | null;
  product_id: number;
  product_name: string;
  description: string;
  is_otc: boolean;
  category_name: string | null;
  pharmacy_name: string;
  pharmacy_address: string;
  /** Not returned by the API yet. Shown as the crossed-out price when present. */
  original_price?: string | number | null;
  /** Optional product image URL; a placeholder is shown when missing. */
  image_url?: string | null;
}

export type PackagingUnit = 'Strip' | 'Packet' | 'Bottle' | 'Pack';

export interface Category {
  id: number;
  name: string;
}

export interface CartItem {
  product: ProductBatch;
  quantity: number;
}

export type UserRole = 'buyer' | 'seller' | 'admin';

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
}

export interface Session {
  token: string;
  user: User;
}

export interface ShippingInfo {
  full_name: string;
  mobile: string;
  address: string;
  city: string;
  email: string;
}

export interface Order {
  id: number;
  status: 'pending' | 'confirmed' | 'fulfilled' | 'cancelled';
  subtotal: string | number;
  discount_total?: string | number;
  total: string | number;
  created_at: string;
}

/** Shape of every error body the API sends. */
export interface ApiError {
  error: string;
}
