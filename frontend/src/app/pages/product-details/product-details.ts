import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EgpPipe, TranslatePipe } from '../../core/i18n/translate.pipe';
import { discountPercent, isUrgentExpiry, originalPrice, price } from '../../core/pricing';
import { CartService } from '../../core/services/cart.service';
import { ProductService } from '../../core/services/product.service';
import { ProductCard } from '../../shared/product-card/product-card';
import { QuantityStepper } from '../../shared/quantity-stepper/quantity-stepper';

const LOW_STOCK = 5;
const RECOMMENDED_COUNT = 4;

@Component({
  selector: 'app-product-details',
  imports: [RouterLink, DatePipe, TranslatePipe, EgpPipe, ProductCard, QuantityStepper],
  templateUrl: './product-details.html',
  styleUrl: './product-details.scss',
})
export class ProductDetails {
  private readonly productService = inject(ProductService);
  private readonly cart = inject(CartService);

  /** Batch id from the `products/:id` route. */
  readonly id = input.required<string>();

  /** The API has no single-batch endpoint yet, so we load the list and pick one. */
  protected readonly batches = rxResource({
    stream: () => this.productService.getBatches(),
    defaultValue: [],
  });

  protected readonly product = computed(
    () => this.batches.value().find((p) => p.batch_id === Number(this.id())) ?? null,
  );

  protected readonly recommended = computed(() => {
    const current = this.product();
    if (!current) {
      return [];
    }
    const others = this.batches.value().filter((p) => p.batch_id !== current.batch_id);
    const sameCategory = others.filter((p) => p.category_name === current.category_name);
    const rest = others.filter((p) => p.category_name !== current.category_name);
    return [...sameCategory, ...rest].slice(0, RECOMMENDED_COUNT);
  });

  protected readonly inCart = computed(() => {
    const current = this.product();
    return current ? this.cart.quantityOf(current.batch_id) : 0;
  });
  protected readonly canAdd = computed(
    () => (this.product()?.quantity_available ?? 0) - this.inCart(),
  );
  /** Resets to 1 whenever the user opens a different product. */
  protected readonly quantity = linkedSignal({ source: this.id, computation: () => 1 });
  protected readonly justAdded = signal(false);

  protected readonly price = computed(() => (this.product() ? price(this.product()!) : 0));
  protected readonly originalPrice = computed(() =>
    this.product() ? originalPrice(this.product()!) : null,
  );
  protected readonly discount = computed(() =>
    this.product() ? discountPercent(this.product()!) : 0,
  );
  protected readonly urgent = computed(() =>
    this.product() ? isUrgentExpiry(this.product()!) : false,
  );
  protected readonly lowStock = computed(
    () => (this.product()?.quantity_available ?? 0) <= LOW_STOCK,
  );

  protected addToCart(): void {
    const current = this.product();
    if (!current) {
      return;
    }
    this.cart.add(current, this.quantity());
    this.quantity.set(1);
    this.justAdded.set(true);
    setTimeout(() => this.justAdded.set(false), 1200);
  }
}
