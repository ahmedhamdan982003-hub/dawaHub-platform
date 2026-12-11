import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { EgpPipe, TranslatePipe } from '../../core/i18n/translate.pipe';
import { OrderService } from '../../core/services/order.service';

@Component({
  selector: 'app-orders',
  imports: [RouterLink, DatePipe, TranslatePipe, EgpPipe],
  template: `
    <div class="container page">
      <h1 class="page-title">{{ 'orders.title' | t }}</h1>

      @if (orders.isLoading()) {
        <p class="state-message">{{ 'common.loading' | t }}</p>
      } @else if (orders.error()) {
        <div class="state-message">
          <p>{{ 'common.genericError' | t }}</p>
          <button type="button" class="btn btn-outline" (click)="orders.reload()">
            {{ 'common.retry' | t }}
          </button>
        </div>
      } @else {
        @if (orders.value().length === 0) {
          <div class="state-message">
            <p>{{ 'orders.empty' | t }}</p>
            <a class="btn btn-primary" routerLink="/products">{{ 'cart.startShopping' | t }}</a>
          </div>
        } @else {
          <div class="table-wrap card">
            <table>
              <thead>
                <tr>
                  <th scope="col">{{ 'orders.order' | t }}</th>
                  <th scope="col">{{ 'orders.date' | t }}</th>
                  <th scope="col">{{ 'orders.status' | t }}</th>
                  <th scope="col">{{ 'orders.total' | t }}</th>
                </tr>
              </thead>
              <tbody>
                @for (order of orders.value(); track order.id) {
                  <tr>
                    <td class="ltr">#DH-{{ order.id }}</td>
                    <td class="ltr">{{ order.created_at | date: 'dd/MM/yyyy' }}</td>
                    <td>
                      <span class="status" [attr.data-status]="order.status">
                        {{ 'orders.statuses.' + order.status | t }}
                      </span>
                    </td>
                    <td>{{ order.total | egp }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      }
    </div>
  `,
  styles: `
    .page-title {
      margin-bottom: 24px;
    }
    .table-wrap {
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      padding: 14px 20px;
      text-align: start;
      white-space: nowrap;
    }
    th {
      color: var(--color-muted);
      font-size: 14px;
      font-weight: 600;
    }
    tbody tr {
      border-top: 1px solid var(--color-border-soft);
    }
    .status {
      padding: 2px 10px;
      border-radius: 999px;
      background: #fff4e5;
      color: #8a4b00;
      font-size: 13px;
      font-weight: 600;
    }
    .status[data-status='confirmed'],
    .status[data-status='fulfilled'] {
      background: #e3f4e8;
      color: var(--color-primary-dark);
    }
    .status[data-status='cancelled'] {
      background: #fdecea;
      color: #8a1c0c;
    }
  `,
})
export class Orders {
  private readonly orderService = inject(OrderService);

  protected readonly orders = rxResource({
    stream: () => this.orderService.getMyOrders(),
    defaultValue: [],
  });
}
