import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EgpPipe, TranslatePipe } from '../../core/i18n/translate.pipe';
import { ProductBatch } from '../../core/models';
import { originalPrice, price } from '../../core/pricing';
import { CartService } from '../../core/services/cart.service';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, DatePipe, TranslatePipe, EgpPipe],
  templateUrl: './product-card.html',
  styleUrl: './product-card.scss',
})
export class ProductCard {
  private readonly cart = inject(CartService);

  readonly product = input.required<ProductBatch>();
  /** `compact` is the small card used in "Recommended for you". */
  readonly variant = input<'default' | 'compact'>('default');
  readonly showExpiry = input(true);

  protected readonly price = computed(() => price(this.product()));
  protected readonly originalPrice = computed(() => originalPrice(this.product()));
  protected readonly image = computed(
    () => this.product().image_url || 'images/product-placeholder.svg',
  );
  protected readonly soldOut = computed(
    () => this.cart.quantityOf(this.product().batch_id) >= this.product().quantity_available,
  );
  protected readonly justAdded = signal(false);

  protected addToCart(): void {
    this.cart.add(this.product());
    this.justAdded.set(true);
    setTimeout(() => this.justAdded.set(false), 1200);
  }
}
