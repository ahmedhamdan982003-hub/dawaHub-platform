import { computed, effect, Injectable, signal } from '@angular/core';
import { CartItem, ProductBatch } from '../models';
import { originalPrice, price } from '../pricing';
import { readJson, writeJson } from '../storage';

const CART_KEY = 'dawahub.cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly itemsSignal = signal<CartItem[]>(readJson<CartItem[]>(CART_KEY, []));

  readonly items = this.itemsSignal.asReadonly();
  readonly count = computed(() => this.items().reduce((sum, item) => sum + item.quantity, 0));
  readonly subtotal = computed(() =>
    this.items().reduce((sum, item) => sum + price(item.product) * item.quantity, 0),
  );
  readonly savings = computed(() =>
    this.items().reduce((sum, item) => {
      const original = originalPrice(item.product);
      return original ? sum + (original - price(item.product)) * item.quantity : sum;
    }, 0),
  );

  constructor() {
    effect(() => writeJson(CART_KEY, this.items()));
  }

  quantityOf(batchId: number): number {
    return this.items().find((item) => item.product.batch_id === batchId)?.quantity ?? 0;
  }

  /** Adds to the cart, never going above the stock the seller has. */
  add(product: ProductBatch, quantity = 1): void {
    const current = this.quantityOf(product.batch_id);
    this.setQuantity(product, current + quantity);
  }

  setQuantity(product: ProductBatch, quantity: number): void {
    const capped = Math.min(Math.max(quantity, 0), product.quantity_available);
    this.itemsSignal.update((items) => {
      const others = items.filter((item) => item.product.batch_id !== product.batch_id);
      if (capped === 0) {
        return others;
      }
      const exists = others.length !== items.length;
      const next = { product, quantity: capped };
      return exists
        ? items.map((item) => (item.product.batch_id === product.batch_id ? next : item))
        : [...items, next];
    });
  }

  remove(batchId: number): void {
    this.itemsSignal.update((items) => items.filter((item) => item.product.batch_id !== batchId));
  }

  clear(): void {
    this.itemsSignal.set([]);
  }
}
