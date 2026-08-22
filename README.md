# Elite Store

An online clothing store built with **Next.js (App Router)** and **Payload CMS 3.x**, backed by **Postgres**. Payload runs *inside* the Next.js app — the storefront reads data through Payload's Local API in Server Components, so there's no separate backend server to run.

> **Picking this project up from someone else?** Read
> [What is running right now](#what-is-running-right-now) for the live infrastructure,
> then [Handing this project to another developer](#handing-this-project-to-another-developer)
> for how to take it over. [Getting started (local)](#getting-started-local) gets you
> running on your own machine in about five minutes.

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
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob. **Leave unset locally** — with no token the storage plugin stands down and uploads keep going to `media/` on disk. A deployment sets it by connecting a Blob store, which injects the value. |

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

## Payments (Stripe)

**There is no Stripe account behind this project yet.** The `STRIPE_*` variables on
the deployment are empty, so checkout will fail until somebody creates one. Nothing
else depends on them — the catalogue, the admin panel and the cart all work without
Stripe.

Setting one up from nothing:

1. Create a free account at [stripe.com](https://stripe.com). No business details are
   needed to work in **test mode**, which is where you should stay until the store is
   really selling. Activating the account for live payments needs a legal entity, a
   bank account and a few days of Stripe's review.
2. Copy the **test** secret key (Dashboard → Developers → API keys → *Secret key*,
   starts `sk_test_`) into `STRIPE_SECRET_KEY`.
3. Forward webhooks to your machine and copy the printed `whsec_…` into
   `STRIPE_WEBHOOK_SECRET`:
   ```bash
   stripe listen --forward-to localhost:3000/stripe-webhook
   ```
4. Restart `npm run dev` (env vars load at startup).
5. Check out with test card **`4242 4242 4242 4242`**, any future expiry, any CVC/ZIP.
   The order appears in `/admin` and flips to **paid** when the webhook fires.

### On a deployment

`stripe listen` is a development tool — it forwards to *your* laptop. A deployed site
needs a real endpoint instead:

1. Stripe Dashboard → Developers → **Webhooks** → *Add endpoint*.
2. URL: `https://<your-domain>/stripe-webhook`.
3. Subscribe to **`checkout.session.completed`** and nothing else — it is the only
   event [src/app/stripe-webhook/route.ts](src/app/stripe-webhook/route.ts) handles.
4. Copy that endpoint's signing secret into `STRIPE_WEBHOOK_SECRET` on the host, and
   the matching `STRIPE_SECRET_KEY` alongside it. Test-mode keys and live-mode keys
   have separate webhook endpoints and separate signing secrets; mixing the two is
   the usual reason a webhook returns 400 and orders stay **pending** forever.

How it works: the browser only sends *which variant + quantity* to
`/checkout-session`, which re-prices from the database (never trusting the client),
records a **pending** order, and creates a Stripe Checkout Session. After payment,
Stripe calls `/stripe-webhook` (signature-verified) which marks the order **paid**.
Because the order is written *before* payment, an abandoned checkout leaves a pending
row behind — that is deliberate, not a bug.

## What is running right now

| Thing | Where |
|---|---|
| Live site | <https://elite-project-one.vercel.app> |
| Admin panel | <https://elite-project-one.vercel.app/admin> |
| Host | Vercel project `elite-project` |
| Database | Neon Postgres, provisioned through the Vercel Marketplace as `neon-coral-pocket` |
| Uploads | Vercel Blob store `elite-store-media` (public), connected to Production and Preview |
| Catalogue | Seeded — 4 categories, 6 products, English and Arabic |
| Payments | **Not configured.** No Stripe account exists yet (see [Payments](#payments-stripe)) |
| Email | **Not configured.** `SMTP_*` are empty, so password-reset mail goes nowhere |

The database and Blob store are on free plans and are billed through Neon and Vercel
respectively, not through this repository.

## Deploying (Vercel)

The app runs on Vercel unchanged — `docker-compose.yml` and the `Dockerfile` are for
local development and self-hosting, and Vercel ignores both.

From an empty Vercel account, in order:

1. **Import the repository.** Vercel detects Next.js on its own. Do not override the
   build command: [vercel.json](vercel.json) already points it at `npm run vercel-build`.

2. **A Postgres database.** Storage → Create → Neon (or any hosted Postgres). The
   marketplace route is the least error-prone, because Vercel injects `DATABASE_URL`
   and its siblings into the project itself and there is no connection string to copy
   by hand. If you bring your own, use the provider's **pooled** string — serverless
   functions open a connection per invocation and will exhaust a direct one — and keep
   `?sslmode=require`. The variable this project reads is `DATABASE_URL`; some
   integrations inject `POSTGRES_URL` instead, in which case copy the value across
   rather than renaming code.

3. **A Blob store for uploads.** Storage → Create → Blob, connected to Production and
   Preview but **not** Development. Vercel injects `BLOB_READ_WRITE_TOKEN`, and the
   storage plugin switches on by itself (see [src/payload.config.ts](src/payload.config.ts)).
   Without it, uploads are written into a container that is discarded moments later
   and the images go missing with no error. Leaving Development unconnected is what
   keeps local uploads going to `media/` on disk.

4. **The remaining variables**, for Production *and* Preview:

   - `PAYLOAD_SECRET` — a fresh random value (`openssl rand -hex 32`), not the one from
     anybody's `.env`.
   - `NEXT_PUBLIC_SERVER_URL` — the deployment's own URL, no trailing slash.
   - `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` — see [Payments](#payments-stripe).
   - `SMTP_*` — see [Email](#email-password-resets). Mailpit is local-only; a
     deployment needs a real provider.

5. **Deploy, then create the first admin user** at `/admin`. The database is empty and
   nobody can log in until somebody fills in that form. `npm run seed` adds the sample
   catalogue afterwards if you want it — point `DATABASE_URL` at the remote database
   and set `NODE_ENV=production` when you run it, or Payload will try to push schema
   changes to production instead of using the migrations.

### The environment-variable trap that will cost you an afternoon

Vercel lets you mark a variable **Sensitive**, which makes its value unreadable
afterwards. Sensitive variables are injected **only at runtime** — they are not
present during the build. Three of this project's variables are needed *while
building* and must therefore stay non-sensitive:

| Variable | Needed at build because |
|---|---|
| `DATABASE_URL` | `payload migrate` runs in the build step |
| `PAYLOAD_SECRET` | Payload refuses to initialise without it, including for migrations |
| `NEXT_PUBLIC_SERVER_URL` | `NEXT_PUBLIC_*` values are inlined into the client bundle at build time |

Mark those sensitive and the build fails with `missing secret key` or
`ECONNREFUSED 127.0.0.1:5432` — or, worse, succeeds and ships a site whose client
bundle points at `http://localhost:3000`. `STRIPE_*` and `SMTP_*` are only read at
runtime and are fine left sensitive.

### Migrations

`src/migrations` holds one baseline that builds the entire schema from an empty
database. `npm run vercel-build` runs `payload migrate` and then the build, so every
deploy applies whatever is outstanding, and a deploy whose migrations fail stops there
instead of shipping a site with nothing behind it.

Development never reads that folder — `next dev` runs Payload in **push** mode, which
syncs the config to your local database directly. Two consequences worth knowing:

- Never run `payload migrate` against a database that push has already shaped. It will
  ask for confirmation and then do damage.
- After a schema change, `npm run generate:types` covers development, but the deployed
  database needs a migration: `npm run payload migrate:create <name>`, committed with
  the change that caused it.

### What it costs

Vercel's **Hobby plan is for non-commercial use only** — a store that actually takes
money needs **Pro**, which is $20 per member per month
([fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines),
[Hobby plan](https://vercel.com/docs/plans/hobby)). That is a licensing line, not a
technical one: the site runs identically on both.

Neon's free plan gives 0.5 GB of storage and 100 compute-hours a month, which a
catalogue of this size will not approach. Vercel Blob has a free allowance and then
bills by storage and transfer. Nothing here needs a card until the store is real.

## Handing this project to another developer

Three ways, cheapest first.

**Invite them.** Vercel → team → Members. They get the running project, its database
and its Blob store without anything moving. Best when you are staying involved.

**Transfer the project.** Vercel → project → Settings → General → *Transfer Project*.
Environment variables are copied across, but **marketplace integrations are not** —
the Neon database and the Blob store have to be reconnected by the new owner
afterwards, and until they are, the deployment has no database. Plan for a few minutes
of downtime and do it deliberately.

**Let them deploy their own.** Follow [Deploying (Vercel)](#deploying-vercel) against
their own account. This is the cleanest handover if you are stepping away entirely,
and it is the only one that leaves your billing untouched. Moving what already exists:

- **Schema** — nothing to move. Their first deploy runs the migration and builds it.
- **Content** — `pg_dump` the old database and restore into the new one, or, if both
  are Neon projects, branch or restore from a snapshot. Products, categories, orders
  and site settings all live in Postgres.
- **Uploaded images** — those live in the Blob store, not in Postgres. The rows hold
  filenames, so a database copied without its blobs renders every product with a
  broken image. Either transfer the store or re-upload through `/admin`.
- **Secrets** — regenerate `PAYLOAD_SECRET` rather than passing it on, and issue their
  own Stripe and SMTP credentials. Whoever is leaving should lose access to both.

Do not forget the GitHub repository itself: the new developer needs push access, or a
fork of their own, or the deployment will keep building from a repository they cannot
change.

## Hosting it somewhere other than Vercel

Nothing here is Vercel-specific except the Blob storage plugin, which stands down on
its own when `BLOB_READ_WRITE_TOKEN` is absent. What any host needs:

- **Node 20.9+**, a **Postgres** database, and somewhere durable for uploads.
- `payload migrate` run before the app starts.
- The same environment variables as above.

The [Dockerfile](Dockerfile) builds a self-contained image from Next's `standalone`
output and is the path of least resistance for a VPS, Railway, Render, Fly, or a
container platform. Note that `output: 'standalone'` in [next.config.ts](next.config.ts)
switches itself **off** when a build adapter is present, which is how Vercel builds —
so the same config serves both without a fork.

The one thing to plan for is uploads. Vercel Blob is reachable from anywhere with the
token, so a self-hosted app can keep using it; otherwise mount a persistent volume at
`media/` and leave the token unset, or swap in one of Payload's other storage adapters
(S3, Azure, GCS). What does not work is a container with an ephemeral filesystem and no
token: uploads will appear to succeed and quietly vanish.

`docker-compose.yml` is **not** a production stack — it exists to give local
development a Postgres and a mail catcher.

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
