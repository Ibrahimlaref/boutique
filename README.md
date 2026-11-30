# Maison Pas — boutique chaussures & sacs (Django + React/TypeScript)

An Algerian e-commerce store for shoes and bags, with cash-on-delivery orders, delivery to all
69 wilayas, French + Arabic (RTL) and a custom staff dashboard. "Maison Pas" is a placeholder brand:
rename it in **Dashboard → Contenu & réglages**. The product images are generated placeholders;
upload your own photos from the dashboard.

## Features

**Storefront**
- Home: hero slider, category showcase, trending products by category, new arrivals, sale rail, testimonials, FAQ, store locations
- Shop: filters for category, size, colour, price, on sale, in stock and new. Sort, pagination and live search. Filters are kept in the URL, so links can be shared
- Product page: gallery with thumbnails, hover zoom, lightbox and swipe; colour swatches and size buttons (sizes out of stock are disabled); size guide; stock status and SKU
- Shipping estimator per wilaya (home or stop-desk price, delivery time)
- **Express cash-on-delivery order form right on the product page**, plus add to cart, wishlist, share and a WhatsApp message prefilled with the product
- Tabs for description, details, delivery & exchange, and reviews; related products, recently viewed, previous / next product
- Sticky buy bar on mobile
- Cart drawer and cart page, free-shipping progress bar, one-page checkout with live quote and promo codes, order confirmation page, order tracking by number + phone
- Optional customer accounts: order history, saved addresses, profile, wishlist (a guest wishlist is merged into the account at login)
- Reviews (moderated, "verified purchase" badge), exchange & claims form, contact form
- About, FAQ and privacy pages
- French / Arabic with full RTL, light / dark / auto theme, SEO meta and Product JSON-LD

**Dashboard** (`/dashboard`, staff accounts only; in French)
- Overview: orders to confirm, revenue, average basket, low stock, daily revenue / orders chart, status breakdown, best sellers
- Orders: status pipeline (new → confirmed → shipped → delivered / returned / cancelled), call / WhatsApp the customer, printable delivery slip, tracking number, internal note, status history
- Products: create / edit in FR + AR, colour × size stock grid, photo upload (per colour) and reordering
- Categories, colours, sizes · Shipping prices for the 69 wilayas (with bulk apply) · Promo codes · Review moderation · Claims & messages · Customers · Content (banners, FAQ, stores, testimonials, store settings)
- The Django admin is still available at `/admin/` as a fallback

**Back-end safeguards**
- Prices, shipping and discounts are always recomputed on the server
- Stock is reserved in a transaction (`select_for_update`) and restored when an order is cancelled or returned
- Algerian phone validation, honeypot fields and rate limiting against fake COD orders
- JWT auth: the access token is kept in memory, the refresh token in an httpOnly cookie

## Architecture

```
backend/                      Django 5.2 LTS + Django REST Framework
  config/settings/            base · dev · prod · test
  apps/
    core/        site settings, slides, FAQ, stores, testimonials, contact, seed command
    catalog/     categories, products, images, colours, sizes, variants (SKU / stock)
    shipping/    69 wilayas with home / stop-desk prices, communes
    orders/      orders, items, status history — services.py holds the pricing & stock logic
    promotions/  coupons
    accounts/    custom user (email login), addresses, JWT cookie auth
    reviews/ wishlist/ claims/
    dashboard/   staff-only API (stats, CRUD, order pipeline)
  tests/         pytest (orders, pricing, stock, coupons, auth, permissions)

frontend/                     Vite + React 19 + TypeScript
  src/
    api/         axios client (auto refresh), endpoints, types generated from the OpenAPI schema
    app/         router, providers
    components/  ui/ (design system), layout/ (header, drawers, footer)
    features/    home, catalog, product, checkout, account, wishlist, reviews, content, dashboard
    i18n/        fr.ts, ar.ts (type-checked keys)
    stores/      zustand: cart, wishlist, auth, preferences
```

Stack: TanStack Query · Zustand · React Router · react-hook-form + Zod · Tailwind CSS v4 · i18next ·
Embla carousel · Recharts · Vitest. The dashboard is a lazily loaded chunk, so customers never download it.

## Getting started

Requirements: Python 3.12+ and Node 20+.

### Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env                # then edit the values
python manage.py migrate
python manage.py seed_demo            # demo catalog, 69 wilayas, content, staff account
python manage.py runserver
```

`seed_demo` creates the staff account from `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` (see
`.env.example`). **Change that password** before going online. Use `seed_demo --reset` to rebuild
the demo catalog.

API docs (Swagger): http://127.0.0.1:8000/api/docs/

### Frontend

```powershell
cd frontend
npm install
npm run dev                           # http://localhost:5173 (proxies /api and /media to :8000)
```

### Checks

```powershell
cd backend;  python -m pytest
cd frontend; npm run typecheck; npm run lint; npm test; npm run build
```

After changing serializers, regenerate the API types:
`python manage.py spectacular --file ../frontend/openapi.yml` and then
`npx openapi-typescript openapi.yml -o src/api/schema.d.ts` in `frontend/`.

## Production notes

**Free hosting (Render + Neon + Cloudflare R2 + Vercel): step-by-step in [DEPLOY.md](DEPLOY.md).**

- Set `DJANGO_SETTINGS_MODULE=config.settings.prod`, `DJANGO_SECRET_KEY`, `DATABASE_URL` (PostgreSQL) and `DJANGO_ALLOWED_HOSTS`
- `npm run build`, then serve `frontend/dist` with any static host or Nginx; proxy `/api`, `/admin` and `/media` to Gunicorn (`gunicorn config.wsgi`)
- Wilaya numbering 59–69 follows the 2025 reform. Prices are demo defaults: edit them in **Dashboard → Livraison**
- Import the full list of communes with `python manage.py import_communes communes.csv` (columns `wilaya_code,name_fr,name_ar`). Customers can always type their commune; suggestions come from the communes already loaded
