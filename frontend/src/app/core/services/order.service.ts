import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { CartItem, Order, ShippingInfo } from '../models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  /**
   * Places a buyer order. The API ignores `shipping` today; it is sent so the
   * backend can start storing it without a frontend change.
   */
  placeOrder(items: CartItem[], shipping: ShippingInfo): Observable<Order> {
    const body = {
      items: items.map((item) => ({
        inventory_batch_id: item.product.batch_id,
        quantity: item.quantity,
      })),
      shipping,
    };
    return this.http.post<{ order: Order }>('/api/v1/orders', body).pipe(map((res) => res.order));
  }

  getMyOrders(): Observable<Order[]> {
    return this.http
      .get<{ orders: Order[] }>('/api/v1/orders/my-orders')
      .pipe(map((res) => res.orders));
  }
}
