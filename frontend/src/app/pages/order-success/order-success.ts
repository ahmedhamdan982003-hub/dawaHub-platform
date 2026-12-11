import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { EgpPipe, TranslatePipe } from '../../core/i18n/translate.pipe';
import { OrderSuccessState } from '../checkout/checkout';

@Component({
  selector: 'app-order-success',
  imports: [RouterLink, TranslatePipe, EgpPipe],
  templateUrl: './order-success.html',
  styleUrl: './order-success.scss',
})
export class OrderSuccess {
  private readonly router = inject(Router);

  /** Passed by the checkout page through navigation state. */
  protected readonly order = (history.state ?? {}) as Partial<OrderSuccessState>;

  constructor() {
    if (!this.order.orderId) {
      this.router.navigate(['/']);
    }
  }
}
