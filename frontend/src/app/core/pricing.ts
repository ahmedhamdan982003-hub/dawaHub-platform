import { ProductBatch } from './models';

export const SHIPPING_FEE = 40;

/** Days left before a batch expires at which we flag it as urgent. */
export const URGENT_EXPIRY_DAYS = 30;

export function price(product: ProductBatch): number {
  return Number(product.unit_price);
}

/** The pre-discount price, or null when the API does not send one. */
export function originalPrice(product: ProductBatch): number | null {
  const original = Number(product.original_price);
  return original > price(product) ? original : null;
}

export function discountPercent(product: ProductBatch): number {
  const original = originalPrice(product);
  return original ? Math.round((1 - price(product) / original) * 100) : 0;
}

export function daysUntilExpiry(product: ProductBatch): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(product.expires_on);
  expiry.setHours(0, 0, 0, 0);
  return Math.round((expiry.getTime() - today.getTime()) / 86_400_000);
}

export function isUrgentExpiry(product: ProductBatch): boolean {
  return daysUntilExpiry(product) <= URGENT_EXPIRY_DAYS;
}
