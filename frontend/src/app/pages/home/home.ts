import { Component, computed, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { ProductService } from '../../core/services/product.service';
import { ProductCard } from '../../shared/product-card/product-card';

const FEATURED_COUNT = 3;

@Component({
  selector: 'app-home',
  imports: [RouterLink, TranslatePipe, ProductCard],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  private readonly products = inject(ProductService);

  protected readonly batches = rxResource({
    stream: () => this.products.getBatches(),
    defaultValue: [],
  });

  /** The API already sorts by nearest expiry, so these are the most urgent deals. */
  protected readonly featured = computed(() => this.batches.value().slice(0, FEATURED_COUNT));
}
