import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

@Component({
  selector: 'app-footer',
  imports: [RouterLink, TranslatePipe],
  template: `
    <footer class="container footer">
      <a routerLink="/" class="brand">{{ 'brand' | t }}</a>
      <span class="muted">{{ 'products.tagline' | t }} · © {{ year }}</span>
    </footer>
  `,
  styles: `
    .footer {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px;
      padding-block: 24px;
      border-top: 1px solid var(--color-border);
      font-size: 14px;
    }
    .brand {
      font-weight: 700;
      text-decoration: none;
    }
  `,
})
export class Footer {
  protected readonly year = new Date().getFullYear();
}
