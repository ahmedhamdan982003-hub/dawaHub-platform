import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { EgpPipe, TranslatePipe } from '../../core/i18n/translate.pipe';
import { TranslationService } from '../../core/i18n/translation.service';
import { ApiError, ShippingInfo } from '../../core/models';
import { price, SHIPPING_FEE } from '../../core/pricing';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';

/** Egyptian mobile numbers: 010, 011, 012 or 015 followed by 8 digits. */
const EGYPT_MOBILE = /^01[0125]\d{8}$/;

export interface OrderSuccessState {
  orderId: number;
  total: number;
}

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, TranslatePipe, EgpPipe],
  templateUrl: './checkout.html',
  styleUrl: './checkout.scss',
})
export class Checkout {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);
  private readonly orders = inject(OrderService);
  private readonly i18n = inject(TranslationService);
  protected readonly cart = inject(CartService);

  protected readonly price = price;
  protected readonly shippingFee = SHIPPING_FEE;
  protected readonly finalTotal = computed(() => this.cart.subtotal() + SHIPPING_FEE);

  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly form = this.fb.group({
    full_name: ['', Validators.required],
    mobile: ['', [Validators.required, Validators.pattern(EGYPT_MOBILE)]],
    address: ['', Validators.required],
    city: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
  });

  constructor() {
    const user = inject(AuthService).user();
    if (user) {
      this.form.patchValue({ full_name: user.full_name, email: user.email });
    }
    if (this.cart.items().length === 0) {
      this.router.navigate(['/cart']);
    }
  }

  protected showError(field: keyof ShippingInfo): boolean {
    const control = this.form.controls[field];
    return control.invalid && control.touched;
  }

  protected placeOrder(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    this.errorMessage.set(null);

    const total = this.finalTotal();
    this.orders.placeOrder(this.cart.items(), this.form.getRawValue()).subscribe({
      next: (order) => {
        this.cart.clear();
        const state: OrderSuccessState = { orderId: order.id, total };
        this.router.navigate(['/order-success'], { state });
      },
      error: (error: HttpErrorResponse) => {
        this.submitting.set(false);
        this.errorMessage.set(this.describeError(error));
      },
    });
  }

  private describeError(error: HttpErrorResponse): string {
    if (error.status === 403) {
      return this.i18n.t('checkout.buyersOnly');
    }
    // Stock and expiry problems come back as 400/404 with a useful message.
    const apiMessage = (error.error as ApiError | null)?.error;
    return error.status < 500 && apiMessage ? apiMessage : this.i18n.t('common.genericError');
  }
}
