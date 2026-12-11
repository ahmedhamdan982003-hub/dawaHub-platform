import { inject, Pipe, PipeTransform } from '@angular/core';
import { TranslateParams, TranslationService } from './translation.service';

const amountFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

/** `{{ 'home.title' | t }}` — impure so it re-runs when the language changes. */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(TranslationService);

  transform(key: string, params?: TranslateParams): string {
    return this.i18n.t(key, params);
  }
}

/** `{{ 800 | egp }}` → "EGP 800" or "800 ج.م" depending on the language. */
@Pipe({ name: 'egp', pure: false })
export class EgpPipe implements PipeTransform {
  private readonly i18n = inject(TranslationService);

  transform(value: number | string | null | undefined): string {
    return this.i18n.t('common.currency', { amount: amountFormat.format(Number(value ?? 0)) });
  }
}
