import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';

@Component({
  selector: 'app-about',
  imports: [RouterLink, TranslatePipe],
  template: `
    <div class="container page">
      <h1 class="page-title">{{ 'about.title' | t }}</h1>
      <p class="intro">{{ 'about.intro' | t }}</p>

      <ul class="values">
        @for (value of values; track value) {
          <li class="card">
            <h2>{{ 'about.' + value + 'Title' | t }}</h2>
            <p>{{ 'about.' + value + 'Text' | t }}</p>
          </li>
        }
      </ul>

      <a class="btn btn-primary" routerLink="/products">{{ 'home.shop' | t }}</a>
    </div>
  `,
  styles: `
    .intro {
      max-width: 760px;
      margin: 16px 0 40px;
      font-size: 20px;
    }
    .values {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 24px;
      margin: 0 0 40px;
      padding: 0;
      list-style: none;
    }
    .values li {
      padding: 24px;
    }
    h2 {
      color: var(--color-primary);
      font-size: 22px;
    }
    p {
      margin: 8px 0 0;
    }
  `,
})
export class About {
  protected readonly values = ['waste', 'access', 'trust'];
}
