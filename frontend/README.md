# Dawa Hub — Angular frontend

The buyer website for Dawahub, built with Angular 22 (standalone components and signals).
It follows the Dawa Hub Figma design and talks to the Express API in `../server`.

## Requirements

- Node.js 22.22.3+ or 24.15+ (required by Angular CLI 22)
- The backend running on <http://localhost:3000> (see the root `README.md`)

## Run locally

```sh
cd frontend
npm install
npm start
```

Open <http://localhost:4200>. During development, every `/api` request is forwarded to
`http://localhost:3000` by `proxy.conf.json`, so no CORS setup is needed.

`npm run build` creates the production build in `dist/frontend/browser`.

## Pages

| Route            | Page                                   | Login needed |
| ---------------- | -------------------------------------- | ------------ |
| `/`              | Home: hero and featured products       | No           |
| `/products`      | Shop: search, category, sort, pages    | No           |
| `/products/:id`  | Product details (`id` = batch id)      | No           |
| `/cart`          | Shopping cart                          | No           |
| `/checkout`      | Shipping form and order review         | Yes          |
| `/order-success` | Order confirmation                     | No           |
| `/orders`        | My orders ("Track your order")         | Yes          |
| `/login`         | Sign in                                | No           |
| `/register`      | Create a buyer account                 | No           |
| `/about`         | About Dawa Hub                         | No           |

## Project layout

```text
src/app/
  core/
    models.ts            API types
    pricing.ts           price, discount and expiry helpers
    storage.ts           safe localStorage helpers
    services/            product, order, auth and cart services
    i18n/                English + Arabic text, `t` and `egp` pipes
    guards/              auth and guest route guards
    interceptors/        adds the JWT to API calls
  shared/                header, footer, product card, quantity stepper
  pages/                 one folder per route
public/images/           logo, hero and product placeholder images
```

## Languages

The header button switches between English and Arabic. Arabic switches the page to
right-to-left (`<html dir="rtl">`). All text lives in `core/i18n/en.ts` and `core/i18n/ar.ts`;
add a key to both files and use it in a template with `{{ 'section.key' | t }}`.

## Backend gaps

The API returns product image URLs and the raw inventory-batch discount field.
Some design data is still not derived or sent:

- **Original price / discount**: `discount` is passed through as stored and does
  not affect `unit_price`. The design's crossed-out original price, savings, and
  "Discount > 50%" filter still need an agreed discount formula or an
  `original_price` field in `GET /inventory/batches`.
- **Product images**: `image_url` comes from the product record; a placeholder
  is shown when it is missing.
- **Single product**: there is no `GET /inventory/batches/:id`, so the details page loads the
  full list and picks one batch.
- **Shipping details**: checkout sends `shipping: { full_name, mobile, address, city, email }`
  with `POST /orders`, but the API does not store it yet.
- **Shipping fee**: the site shows a flat EGP 40 fee (`core/pricing.ts`). The API does not add
  it to the order total, so "My orders" shows the total without shipping.
