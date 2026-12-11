import { Component, computed, inject, signal } from '@angular/core';
import { rxResource, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { ProductBatch } from '../../core/models';
import { discountPercent, price } from '../../core/pricing';
import { ProductService } from '../../core/services/product.service';
import { ProductCard } from '../../shared/product-card/product-card';
import { Select, SelectOption } from '../../shared/select/select';

const PAGE_SIZE = 6;

type SortOption = 'expiryAsc' | 'expiryDesc' | 'priceAsc';

const SORTERS: Record<SortOption, (a: ProductBatch, b: ProductBatch) => number> = {
  expiryAsc: (a, b) => a.expires_on.localeCompare(b.expires_on),
  expiryDesc: (a, b) => b.expires_on.localeCompare(a.expires_on),
  priceAsc: (a, b) => price(a) - price(b),
};

@Component({
  selector: 'app-products',
  imports: [TranslatePipe, ProductCard, Select],
  templateUrl: './products.html',
  styleUrl: './products.scss',
})
export class Products {
  private readonly productService = inject(ProductService);
  private readonly i18n = inject(TranslationService);

  protected readonly search = signal('');
  protected readonly categoryId = signal<number | null>(null);
  protected readonly sort = signal<SortOption>('expiryAsc');
  protected readonly bigDiscountOnly = signal(false);
  protected readonly page = signal(1);

  /** Waits for the user to stop typing before asking the API. */
  private readonly debouncedSearch = toSignal(
    toObservable(this.search).pipe(debounceTime(300), distinctUntilChanged()),
    { initialValue: '' },
  );

  protected readonly categories = rxResource({
    stream: () => this.productService.getCategories(),
    defaultValue: [],
  });

  protected readonly batches = rxResource({
    params: () => ({ search: this.debouncedSearch(), categoryId: this.categoryId() }),
    stream: ({ params }) => this.productService.getBatches(params),
    defaultValue: [],
  });

  protected readonly categoryOptions = computed<SelectOption<number | null>[]>(() => [
    { value: null, label: this.i18n.t('products.allCategories') },
    ...this.categories.value().map((category) => ({ value: category.id, label: category.name })),
  ]);

  protected readonly sortOptions = computed<SelectOption<SortOption>[]>(() =>
    (Object.keys(SORTERS) as SortOption[]).map((option) => ({
      value: option,
      label: this.i18n.t(`products.sort${option[0].toUpperCase()}${option.slice(1)}`),
    })),
  );

  protected readonly filtered = computed(() => {
    const list = this.bigDiscountOnly()
      ? this.batches.value().filter((p) => discountPercent(p) > 50)
      : [...this.batches.value()];
    return list.sort(SORTERS[this.sort()]);
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filtered().length / PAGE_SIZE)),
  );
  protected readonly currentPage = computed(() => Math.min(this.page(), this.totalPages()));
  protected readonly pageItems = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filtered().slice(start, start + PAGE_SIZE);
  });
  protected readonly pageNumbers = computed(() =>
    pageWindow(this.currentPage(), this.totalPages()),
  );

  protected readonly hasFilters = computed(
    () => !!this.search() || this.categoryId() !== null || this.bigDiscountOnly(),
  );

  protected onSearch(value: string): void {
    this.search.set(value);
    this.page.set(1);
  }

  protected onCategory(value: number | null | undefined): void {
    this.categoryId.set(value ?? null);
    this.page.set(1);
  }

  protected onSort(value: SortOption | undefined): void {
    this.sort.set(value ?? 'expiryAsc');
    this.page.set(1);
  }

  protected toggleBigDiscount(): void {
    this.bigDiscountOnly.update((on) => !on);
    this.page.set(1);
  }

  protected clearFilters(): void {
    this.search.set('');
    this.categoryId.set(null);
    this.bigDiscountOnly.set(false);
    this.page.set(1);
  }

  protected goTo(page: number): void {
    this.page.set(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

/** Page buttons like "1 2 3 … 9", always showing the first, last and current pages. */
function pageWindow(current: number, total: number): (number | null)[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3].forEach((p) => pages.add(p));
  const sorted = [...pages].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const result: (number | null)[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) {
      result.push(null);
    }
    result.push(p);
  });
  return result;
}
