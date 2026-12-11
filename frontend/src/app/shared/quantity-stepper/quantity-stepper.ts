import { Component, input, model } from '@angular/core';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

/** The "− 1 +" control used on the product and cart pages. */
@Component({
  selector: 'app-quantity-stepper',
  imports: [TranslatePipe],
  template: `
    <div class="stepper">
      <button
        type="button"
        [attr.aria-label]="'common.decrease' | t"
        [disabled]="value() <= min()"
        (click)="value.set(value() - 1)"
      >
        −
      </button>
      <output aria-live="polite">{{ value() }}</output>
      <button
        type="button"
        [attr.aria-label]="'common.increase' | t"
        [disabled]="value() >= max()"
        (click)="value.set(value() + 1)"
      >
        +
      </button>
    </div>
  `,
  styles: `
    .stepper {
      display: inline-flex;
      align-items: center;
      justify-content: space-between;
      min-width: 130px;
      border: 1px solid var(--color-border);
      border-radius: var(--radius-sm);
      background: var(--color-surface);
    }
    button {
      width: 40px;
      height: 36px;
      border: none;
      background: none;
      font-size: 22px;
      font-weight: 700;
      cursor: pointer;
    }
    button:disabled {
      opacity: 0.3;
      cursor: not-allowed;
    }
    output {
      min-width: 32px;
      text-align: center;
      font-size: 20px;
      font-weight: 700;
    }
  `,
})
export class QuantityStepper {
  readonly value = model.required<number>();
  readonly min = input(1);
  readonly max = input(99);
}
