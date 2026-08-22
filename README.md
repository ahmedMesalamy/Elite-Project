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
# 1. Start Postgres + Mailpit (Docker; Postgres on host port 5433, isolated from other projects)
docker compose up -d

# 2. Install dependencies (first time only)
npm install

# 3. Start the dev server (Next.js + Payload admin)
npm run dev
```

Then open:

- **Storefront:** http://localhost:3000
- **Admin panel:** http://localhost:3000/admin (create your first admin user on first visit)
- **Mail inbox:** http://localhost:8025 — every email the app sends in development lands here and nowhere else (see [Email](#email-password-resets))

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
| `NEXT_PUBLIC_SERVER_URL` | Base URL used to build Stripe redirect URLs **and password-reset links** (e.g. `http://localhost:3000`). Must be a URL people can actually reach — not a container hostname. |
| `SMTP_HOST` / `SMTP_PORT` | Mail server for password-reset email. Defaults target the Mailpit container (`127.0.0.1:1025`). **Without `SMTP_HOST`, no mail is sent at all** — Payload falls back to logging it. |
| `SMTP_USER` / `SMTP_PASS` | SMTP credentials. Leave empty for Mailpit, which accepts anonymous mail; real providers require them. |
| `SMTP_FROM_ADDRESS` / `SMTP_FROM_NAME` | The `From:` on outgoing mail. Real providers reject addresses at domains you don't own. |

> **Why port 5433?** The default Postgres port is 5432. This project uses **5433** so its database can run at the same time as other local projects without a port clash.

## Email (password resets)

Password reset is the only mail this app sends, for two separate audiences: admin staff at `/admin/forgot` (link goes to `/admin/reset/…`) and storefront customers at `/[lang]/account/forgot-password` (link goes to `/[lang]/account/reset-password`, in whichever language they were browsing).

### In development, mail never leaves your machine

`docker compose up -d` starts **Mailpit** next to Postgres, and the default `SMTP_HOST=127.0.0.1` / `SMTP_PORT=1025` points at it. Read everything the app sends at **http://localhost:8025**.

> **Waiting for a reset link in Gmail? It will never arrive, and resubmitting the form won't change that.** Nodemailer connects to Mailpit on your own machine; Mailpit swallows the message and files it in its own web inbox. Google is never contacted. Delivery is working perfectly — it's aimed at a local trap on purpose, so development mail can't reach real people by accident. The message you're waiting for is at http://localhost:8025.

Two more things that produce a "nothing was sent" that isn't a bug:

- **Forgot-password always answers `200`,** even for an address with no account, so the form can't be used to probe who has one. The confirmation screen is not proof mail went out.
- **Admin and customer accounts are separate collections.** An address in `users` is not an account on the storefront, and vice versa — the storefront form only mails addresses in `customers`.

### Sending real mail (Gmail)

Gmail requires an **App Password**; your normal account password will not authenticate.

1. Turn on 2-Step Verification at https://myaccount.google.com/security — Gmail refuses SMTP without it.
2. Create an App Password at https://myaccount.google.com/apppasswords — you get 16 characters.
3. Point `.env` at Gmail:
   ```bash
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-address@gmail.com
   SMTP_PASS=<the 16 characters, no spaces>
   SMTP_FROM_ADDRESS=your-address@gmail.com   # must be your Gmail address; Gmail
                                              # rejects mail claiming to be from
                                              # no-reply@elite-store.local
   ```
4. Restart `npm run dev` — env vars are read at startup only.

Don't want to enable 2-Step Verification? **Resend** is easier: a free API key, no phone number, then `SMTP_HOST=smtp.resend.com`, `SMTP_PORT=587`, `SMTP_USER=resend`, `SMTP_PASS=<api key>`.

### Locked out of the admin panel

Skip email entirely and set the password directly against the database:

```bash
npm run admin:password                                  # list admin accounts
npm run admin:password -- you@example.com 'new-password'  # set one
```

Local development only — it needs direct DB access and prints the account list.

## Payments (Stripe, test mode)

1. Add your `STRIPE_SECRET_KEY` (Stripe Dashboard → Developers → API keys) to `.env`.
2. Forward webhooks to the app and copy the printed `whsec_…` into `STRIPE_WEBHOOK_SECRET`:
   ```bash
   stripe listen --forward-to localhost:3000/stripe-webhook
   ```
3. Restart `npm run dev` (env vars load at startup).
4. Check out with test card **`4242 4242 4242 4242`**, any future expiry, any CVC/ZIP. The order appears in `/admin` and flips to **paid** when the webhook fires.

How it works: the browser only sends *which variant + quantity* to `/checkout-session`, which re-prices from the database (never trusting the client), records a **pending** order, and creates a Stripe Checkout Session. After payment, Stripe calls `/stripe-webhook` (signature-verified) which marks the order **paid**.

## Deploying (Vercel)

The app runs on Vercel unchanged — `docker-compose.yml` and the `Dockerfile` are
for local development and self-hosting, and Vercel ignores both. Four things do
need setting up, and the site 500s on every page until the first two are done.

1. **A Postgres database that is reachable from the internet.** Neon, Supabase,
   or Vercel Postgres — the Docker container on your machine is not. Put its
   connection string in `DATABASE_URL`. Serverless functions open a connection
   per invocation, so use the provider's **pooled** string (Neon calls it
   `-pooler`) and keep `?sslmode=require`. If you added the database through a
   Vercel integration, check what it actually injected: several inject
   `POSTGRES_URL`, and this project reads `DATABASE_URL` — copy the value across
   rather than renaming code.

2. **Migrations, on every deploy.** A fresh database has no tables, and Payload
   does not create them at runtime outside dev — every page 500s until they
   exist. `npm run vercel-build` runs `payload migrate` and then the build, and
   `vercel.json` points Vercel's build command at it, so this needs no setting
   in the dashboard. A deploy whose migrations fail now fails loudly, rather
   than shipping a site with nothing behind it.

   `src/migrations` holds one baseline that builds the entire schema from an
   empty database. Development never reads it — `next dev` runs Payload in push
   mode, which syncs the config to your local database directly — so do not run
   `payload migrate` against a database that push has already shaped. After a
   schema change, `npm run generate:types` covers development; the deployed
   database needs a new migration from `payload migrate:create`.

3. **A Blob store for uploads.** Storage → Create → Blob, connected to the
   project. Vercel injects `BLOB_READ_WRITE_TOKEN` and the storage plugin
   switches on by itself (see `src/payload.config.ts`). Without it, uploads are
   written to a container that is thrown away moments later and the images go
   missing with no error. Files uploaded to a deployment before the store was
   connected are already gone; re-upload them.

4. **The rest of the environment.** Same variables as `.env.example`, set for
   Production *and* Preview:

   - `PAYLOAD_SECRET` — a fresh random value, not the one from your `.env`.
   - `NEXT_PUBLIC_SERVER_URL` — the deployment's own URL. It is inlined at build
     time, so changing it needs a redeploy, not just a restart.
   - `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` — the webhook secret comes
     from a real endpoint (Stripe Dashboard → Developers → Webhooks) pointed at
     `https://<your-domain>/stripe-webhook`, not from `stripe listen`.
   - `SMTP_*` — a real provider (see the table above); Mailpit is local-only.

Then visit `/admin` on the deployed site to create the first admin user — the
database is empty, so nobody can log in yet. `npm run seed` fills a database
with sample products if you want them; point `DATABASE_URL` at the remote
database when you run it.

## Available scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the dev server (Next.js + Payload admin) |
| `npm run devsafe` | Same, but clears the `.next` cache first |
| `npm run seed` / `npm run seed:clean` | Add / remove sample products |
| `npm run admin:password` | List admin accounts; with `-- <email> '<password>'`, set one (email-free recovery) |
| `npm run generate:types` | Regenerate `src/payload-types.ts` — **run after any schema change** |
| `npm run build` | Production build |
| `npm run vercel-build` | Run pending migrations, then build — what Vercel runs on deploy |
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
scripts/                # seed.ts / unseed.ts (sample data), set-admin-password.ts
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
