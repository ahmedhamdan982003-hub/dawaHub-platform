import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EgpPipe, TranslatePipe } from '../../core/i18n/translate.pipe';
import { CartItem } from '../../core/models';
import { discountPercent, isUrgentExpiry, originalPrice, price } from '../../core/pricing';
import { CartService } from '../../core/services/cart.service';
import { ProductService } from '../../core/services/product.service';
import { ProductCard } from '../../shared/product-card/product-card';
import { QuantityStepper } from '../../shared/quantity-stepper/quantity-stepper';

const RECOMMENDED_COUNT = 4;

@Component({
  selector: 'app-cart',
  imports: [RouterLink, DatePipe, TranslatePipe, EgpPipe, ProductCard, QuantityStepper],
  templateUrl: './cart.html',
  styleUrl: './cart.scss',
})
export class Cart {
  protected readonly cart = inject(CartService);
  private readonly productService = inject(ProductService);

  protected readonly price = price;
  protected readonly originalPrice = originalPrice;
  protected readonly discountPercent = discountPercent;
  protected readonly isUrgentExpiry = isUrgentExpiry;

  private readonly batches = rxResource({
    stream: () => this.productService.getBatches(),
    defaultValue: [],
  });

  protected readonly recommended = computed(() =>
    this.batches
      .value()
      .filter((p) => this.cart.quantityOf(p.batch_id) === 0)
      .slice(0, RECOMMENDED_COUNT),
  );

  protected setQuantity(item: CartItem, quantity: number): void {
    this.cart.setQuantity(item.product, quantity);
  }
}
