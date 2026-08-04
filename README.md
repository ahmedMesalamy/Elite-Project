# Elite Store

An online clothing store built with **Next.js (App Router)** and **Payload CMS 3.x**, backed by **Postgres**. Payload runs *inside* the Next.js app — the storefront reads data through Payload's Local API in Server Components, so there's no separate backend server to run.

## Features

- **Product catalog** — clothing items with size/color variants, categories, and multiple images.
- **Storefront** — responsive product grid, product detail pages, category/size/color **filters**, and free-text **search** (all driven by URL query params + Payload `where` queries).
- **Shopping cart** — client-side (React Context + `localStorage`) with per-variant lines and stock-aware quantities.
- **Checkout** — Stripe hosted Checkout with prices re-verified server-side, plus **order records** created/updated via a signed Stripe webhook.
- **Admin** — the full Payload admin panel at `/admin`.

## Tech stack

- [Next.js 16](https://nextjs.org) (App Router, TypeScript)
- [Payload CMS 3.x](https://payloadcms.com) — collections, admin panel, Local API
- [Postgres](https://www.postgresql.org) via `@payloadcms/db-postgres` (run locally in Docker)
- [Tailwind CSS v4](https://tailwindcss.com) with `next/font` (Inter + Fraunces)
- [Stripe](https://stripe.com) for payments (test mode)

## Prerequisites

- Node.js **20.9+** (project is on Node 22)
- Docker (for the local Postgres database)
- [Stripe CLI](https://docs.stripe.com/stripe-cli) — only needed to test checkout locally

## Getting started (local)

```bash
# 1. Start Postgres (runs in Docker on host port 5433, isolated from other projects)
docker compose up -d

# 2. Install dependencies (first time only)
npm install

# 3. Start the dev server (Next.js + Payload admin)
npm run dev
```

Then open:

- **Storefront:** http://localhost:3000
- **Admin panel:** http://localhost:3000/admin (create your first admin user on first visit)

### Sample data

Populate the store with demo products (6 products, 4 categories, placeholder images):

```bash
npm run seed        # add sample data
npm run seed:clean  # remove only the sample data (your own products are untouched)
```

## Environment variables

Live in `.env` (see `.env.example`):

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string. Defaults to `postgres://postgres:postgres@127.0.0.1:5433/store`. |
| `PAYLOAD_SECRET` | Signs auth tokens. Keep it secret; `.env` is gitignored. |
| `STRIPE_SECRET_KEY` | Stripe **test** secret key (`sk_test_…`). Required for checkout. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret from `stripe listen` (`whsec_…`). Required for orders to be marked paid. |
| `NEXT_PUBLIC_SERVER_URL` | Base URL used to build Stripe redirect URLs (e.g. `http://localhost:3000`). |

> **Why port 5433?** The default Postgres port is 5432. This project uses **5433** so its database can run at the same time as other local projects without a port clash.

## Payments (Stripe, test mode)

1. Add your `STRIPE_SECRET_KEY` (Stripe Dashboard → Developers → API keys) to `.env`.
2. Forward webhooks to the app and copy the printed `whsec_…` into `STRIPE_WEBHOOK_SECRET`:
   ```bash
   stripe listen --forward-to localhost:3000/stripe-webhook
   ```
3. Restart `npm run dev` (env vars load at startup).
4. Check out with test card **`4242 4242 4242 4242`**, any future expiry, any CVC/ZIP. The order appears in `/admin` and flips to **paid** when the webhook fires.

How it works: the browser only sends *which variant + quantity* to `/checkout-session`, which re-prices from the database (never trusting the client), records a **pending** order, and creates a Stripe Checkout Session. After payment, Stripe calls `/stripe-webhook` (signature-verified) which marks the order **paid**.

## Available scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server (Next.js + Payload admin) |
| `npm run devsafe` | Same, but clears the `.next` cache first |
| `npm run seed` / `npm run seed:clean` | Add / remove sample products |
| `npm run generate:types` | Regenerate `src/payload-types.ts` — **run after any schema change** |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |

To type-check the project: `npx tsc --noEmit`.

## Project structure

```
src/
  app/
    (frontend)/         # storefront: shop, product pages, cart, order-confirmed
    (payload)/          # Payload admin + REST/GraphQL routes (generated)
    checkout-session/   # POST — creates a Stripe Checkout Session
    stripe-webhook/     # POST — Stripe webhook, marks orders paid
  collections/          # Users, Media, Categories, Products, Orders
  components/           # header, footer, product card, filters, search, cart/*
  fields/               # reusable field definitions (e.g. slugField)
  lib/                  # Local API client, queries, cart, filters, formatting, stripe
  payload.config.ts     # registers collections, DB, editor
  payload-types.ts      # auto-generated TypeScript types (do not edit by hand)
scripts/                # seed.ts / unseed.ts (sample data)
```

## How data works here

You describe your data as TypeScript **collections** (in `src/collections`). In development, Payload compares those definitions to the database and creates/updates tables for you automatically ("dev push") — no hand-written SQL. After changing a collection, run `npm run generate:types` so the frontend stays fully typed.

## Roadmap

- [x] **Phase 0** — Project setup, Postgres, admin login
- [x] **Phase 1** — Product data model (Categories, Products with size/color variants, images)
- [x] **Phase 2** — Storefront: listing + product detail pages, filtering, visual design
- [x] **Phase 3** — Shopping cart
- [x] **Phase 4** — Checkout with Stripe + order records *(needs Stripe keys to run)*
- [x] **Phase 5** — Customer accounts, order history, inventory tracking, search
