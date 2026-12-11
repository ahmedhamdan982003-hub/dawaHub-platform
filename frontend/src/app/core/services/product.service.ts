import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { Category, ProductBatch } from '../models';

export interface BatchFilters {
  search?: string;
  categoryId?: number | null;
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);

  /** Available, non-expired batches, nearest expiry first. */
  getBatches(filters: BatchFilters = {}): Observable<ProductBatch[]> {
    let params = new HttpParams();
    if (filters.search?.trim()) {
      params = params.set('search', filters.search.trim());
    }
    if (filters.categoryId) {
      params = params.set('category_id', filters.categoryId);
    }
    return this.http
      .get<{ available_batches: ProductBatch[] }>('/api/v1/inventory/batches', { params })
      .pipe(map((res) => res.available_batches.map(normalizeBatch)));
  }

  getCategories(): Observable<Category[]> {
    return this.http
      .get<{ categories: Category[] }>('/api/v1/products/categories')
      .pipe(map((res) => res.categories.map((c) => ({ ...c, id: Number(c.id) }))));
  }
}

/** Postgres bigint ids arrive as strings; the app compares them as numbers. */
function normalizeBatch(batch: ProductBatch): ProductBatch {
  return {
    ...batch,
    batch_id: Number(batch.batch_id),
    product_id: Number(batch.product_id),
    quantity_available: Number(batch.quantity_available),
  };
}
