# Dawahub starter

A three-tier starter for the near-expiry pharmacy and cosmetics marketplace:

- **Client:** AngularJS 1.8 single-page application
- **API:** Express.js REST API
- **Database:** PostgreSQL

The client and API are served from the same Express origin. The browser only
calls the API; database access stays on the server. This is a modular monolith,
which keeps the initial project simple while leaving room to grow.

> AngularJS 1.x is end-of-life. It is included to match the requested stack;
> consider a supported Angular release for a new production system.

## Requirements

- Node.js 22 or newer
- PostgreSQL 14 or newer

## Run locally

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a local environment file:

   ```sh
   cp .env.example .env
   ```

   Set `JWT_SECRET` in `.env` to a unique, random secret before starting the
   server. For example, generate one with `openssl rand -hex 32`.

3. As a PostgreSQL administrator, create the application user:

   ```sh
   psql -d postgres -c "CREATE ROLE dawahub WITH LOGIN PASSWORD 'dawahub';"
   ```

4. Create the database owned by that user, then apply the initial schema:

   ```sh
   createdb --owner=dawahub dawahub
   psql "postgresql://postgres:password@localhost:5432/dawahub" \
     -f server/src/db/migrations/001_initial_schema.sql
   psql "postgresql://postgres:password@localhost:5432/dawahub" \
     -f server/src/db/migrations/002_product_images_and_batch_metadata.sql
   ```

   `.env.example` contains the matching `DATABASE_URL`. These credentials are
   for local development only; use a strong password outside local development.
   The second migration adds product image URLs and inventory batch discount
   and packaging metadata. It is safe to apply if those columns already exist.

5. Start the server:

   ```sh
   npm start
   ```

6. Open <http://localhost:3000>. The database-backed readiness endpoint is
   available at <http://localhost:3000/api/v1/health>.

Run `npm run check` to check JavaScript syntax.

## Frontend (Angular)

The buyer website lives in `frontend/` (Angular 22). Start the API first, then run
`npm install && npm start` inside `frontend/` and open <http://localhost:4200>.
See [`frontend/README.md`](frontend/README.md) for details.

## Project layout

```text
client/public/          AngularJS app and static assets
server/src/
  app.js                 Express application and middleware
  server.js              HTTP server startup and shutdown
  db/
    pool.js              PostgreSQL connection pool
    migrations/          SQL schema migrations
  routes/                API route modules
```

As the application grows, add feature modules under `server/src/modules/`
(`auth`, `products`, `inventory`, `orders`, and `admin`). Keep routes thin and
put validation, business rules, and persistence in their respective layers.

## Initial data model

The initial migration separates shared `products` from seller-owned
`inventory_batches`. A product may have several batches with distinct expiry
dates and quantities. Order items reference the batch and preserve the
product, price, and discount snapshots used at checkout.

The migrations create the foundational users, seller profiles, roles, catalog,
inventory, orders, and payments tables, with product image URLs and inventory
batch metadata. The non-negative numeric `discount` value is stored as metadata;
it does not change `unit_price` or derive an original price. Migrations do not
create default accounts or implement checkout, authentication, payment
processing, or expiry jobs.

## API Endpoints

All API routes are prefixed with `/api/v1`. Protected routes require a valid JWT token in the `Authorization: Bearer <token>` header.

### Setup Notes for Team Members
After pulling these changes, make sure to:
1. Run `npm install` to install `bcryptjs` and `jsonwebtoken`.
2. Set `JWT_SECRET` in your local `.env` file to a unique, random value.

### Authentication (`/api/v1/auth`)
- `POST /register` — Register a new user (`buyer` or `seller`).
  - Body: `{ "email": "...", "password": "...", "full_name": "...", "role": "buyer" | "seller" }`
- `POST /login` — Authenticate user and receive a JWT token.
  - Body: `{ "email": "...", "password": "..." }`

### Products & Categories (`/api/v1/products`)
- `GET /categories` — *(Public)* List all product categories.
- `POST /categories` — *(Seller / Admin)* Create a new category.
  - Body: `{ "name": "..." }`
- `GET /` — *(Public)* List all active catalog products.
- `POST /` — *(Seller / Admin)* Add a new product to the catalog.
  - Body: `{ "category_id": 1, "name": "...", "description": "...", "product_code": "...", "image_url": "...", "is_otc": true }`

### Inventory & Seller Profiles (/api/v1/inventory)
- POST /profile — (Seller) Create or update pharmacy profile details.
  - Body: { "pharmacy_name": "...", "registration_number": "...", "address": "..." }
- POST /batches — (Seller) Add a near-expiry batch to inventory.
  - Body: { "product_id": 1, "batch_number": "...", "expires_on": "YYYY-MM-DD", "quantity_available": 10, "unit_price": 25.00, "discount": 10, "packaging_unit": "Bottle" }
  - `discount` is optional (defaults to `0`); `packaging_unit` is optional and accepts `Strip`, `Packet`, `Bottle`, or `Pack`.
- GET /batches — (Public) List available non-expired batches sorted by nearest expiry date.
  - Includes the product `image_url`, batch `discount`, and `packaging_unit`.
  - Optional Query Params: ?search=keyword&category_id=1

### Orders (/api/v1/orders)
- POST / — (Buyer) Place a new order and automatically deduct inventory stock.
  - Body: { "items": [{ "inventory_batch_id": 1, "quantity": 2 }] }
- GET /my-orders — (Buyer) Retrieve the authenticated buyer's order history.
- GET /:orderId — (Buyer) Retrieve full invoice details and items for a specific order.

### Admin (`/api/v1/admin`)
- `GET /sellers` — *(Admin)* List all registered pharmacies and their approval status.
- `PATCH /sellers/:sellerId/approve` — *(Admin)* Approve a pharmacy profile.
-