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
- **Checkout (cash on delivery)** — a delivery-details form at `/[lang]/checkout`: the shopper picks their **governorate**, the delivery charge for it is added to the total live, and the order is recorded with no payment taken. Prices and the delivery charge are both re-derived server-side.
- **Delivery by governorate** — all 27 Egyptian governorates as editable rows under **Shop → Governorates**, each with its own charge, optional delivery time, and an on/off switch.
- **Order email** — every order emails the shopper a copy and emails the shop the whole order (name, phone, address, items, totals) so somebody can ring to confirm it.
- **Collections** — hand-picked groups of products (“Best sellers”, “Summer sale”), each with a photo and its own page. One can lead the home page; any can put a photo card there that opens it.
- **Stripe checkout** — still in the codebase and still working, but nothing points at it while payments are off. See [Payments](#payments-stripe).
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
| `ORDER_NOTIFICATION_EMAIL` | Who gets emailed when an order is placed, comma-separated. Optional — prefer **Site Settings → Orders** in the admin panel, which overrides this; both fall back to the first admin account. |
| `STRIPE_SECRET_KEY` | Stripe **test** secret key (`sk_test_…`). Only needed if you switch card payments back on. |
| `STRIPE_WEBHOOK_SECRET` | Signing secret from `stripe listen` (`whsec_…`). Same — unused while payments are off. |
| `NEXT_PUBLIC_SERVER_URL` | Base URL used to build the **admin link in order email**, Stripe redirect URLs **and password-reset links** (e.g. `http://localhost:3000`). Must be a URL people can actually reach — not a container hostname. |
| `SMTP_HOST` / `SMTP_PORT` | Mail server for **order and password-reset email**. Defaults target the Mailpit container (`127.0.0.1:1025`). **Without `SMTP_HOST`, no mail is sent at all** — Payload falls back to logging it, and new orders go unannounced. |
| `SMTP_USER` / `SMTP_PASS` | SMTP credentials. Leave empty for Mailpit, which accepts anonymous mail; real providers require them. |
| `SMTP_FROM_ADDRESS` / `SMTP_FROM_NAME` | The `From:` on outgoing mail. Real providers reject addresses at domains you don't own. |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob. **Leave unset locally** — with no token the storage plugin stands down and uploads keep going to `media/` on disk. A deployment sets it by connecting a Blob store, which injects the value. |

> **Why port 5433?** The default Postgres port is 5432. This project uses **5433** so its database can run at the same time as other local projects without a port clash.

## Email (orders and password resets)

This app sends three kinds of mail, all through the same SMTP settings:

- **The shopper's order copy** — what they ordered, what it costs, where it is going, and a note that we will call to confirm. Written in the language they were shopping in.
- **The shop's order copy** — the same order with the contact details first, because whoever reads it is about to dial a phone. Includes a link straight to the order in `/admin`.
- **Password resets**, for two separate audiences: admin staff at `/admin/forgot` (link goes to `/admin/reset/…`) and storefront customers at `/[lang]/account/forgot-password` (link goes to `/[lang]/account/reset-password`, in whichever language they were browsing).

### Who gets told about a new order

With payments off, an order is a phone call somebody has to make — if that email
goes nowhere the order is simply lost. The recipients are resolved in this order,
and the first one that yields an address wins:

1. **Site Settings → Orders → "Send new orders to"** in the admin panel. Add as
   many addresses as you like; all of them get a copy. This is the one to use.
2. `ORDER_NOTIFICATION_EMAIL` in the environment (comma-separate for several).
3. The **first admin account's** email address — which always exists, since
   somebody had to create it to reach the panel.

The same tab sets the language of the shop's copy, independently of the shopper's.

> **Until SMTP is configured, no order mail is sent at all.** Payload falls back to
> a console stub that logs "Email attempted without being configured" and the order
> is recorded with nobody told about it. In development that is Mailpit's job (below);
> on a deployment it needs a real provider.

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

### Turning on Gmail for the live Vercel deployment

Same five variables, set in Vercel instead of `.env`. Nothing needs rebuilding
in the code — but the deployment **does** need redeploying, because a running
Vercel deployment holds the env vars it was given when it started.

1. **Get an App Password.** At [myaccount.google.com/security](https://myaccount.google.com/security)
   turn on **2-Step Verification** for the Gmail account, then go to
   [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords),
   name it something like `elite-store`, and copy the 16 characters. Without
   2-Step Verification that second page does not exist — that is what "I can't
   find App Passwords" always means. **Your normal Gmail password will not
   work**; Google stopped accepting it over SMTP in 2022.

2. **Add the variables.** Vercel → your project → **Settings → Environment
   Variables**, and add each of these to **Production** (tick Preview and
   Development too if you want them to send):

   | Name | Value |
   |---|---|
   | `SMTP_HOST` | `smtp.gmail.com` |
   | `SMTP_PORT` | `587` |
   | `SMTP_USER` | the full Gmail address |
   | `SMTP_PASS` | the 16 App Password characters, **spaces removed** |
   | `SMTP_FROM_ADDRESS` | the same Gmail address |
   | `SMTP_FROM_NAME` | e.g. `Elite Store` |

   `SMTP_FROM_ADDRESS` has to be the Gmail address itself. Gmail rewrites the
   `From:` header to whatever account authenticated, so putting anything else
   there only makes your own records disagree with what shoppers receive.

   These six are read **at runtime only**, so they are safe to mark
   **Sensitive** — unlike `DATABASE_URL`, `PAYLOAD_SECRET` and
   `NEXT_PUBLIC_SERVER_URL`; see
   [the trap below](#the-environment-variable-trap-that-will-cost-you-an-afternoon).

3. **Say where the orders go.** Either add `ORDER_NOTIFICATION_EMAIL` here too,
   or — better — set it in the admin panel afterwards under **Site Settings →
   Orders**, where you can change it later without a redeploy.

4. **Redeploy.** Vercel → **Deployments** → the newest one → ⋯ → **Redeploy**.
   Adding a variable does not restart anything on its own, so until you do this
   the site keeps running with the old (empty) values and no mail is sent.

5. **Check it.** Place a real order on the live site. Two emails should arrive:
   one to the address you entered at checkout, one to the notification address.
   If neither does, open the deployment's **Runtime Logs** in Vercel and look
   for a line from `[email]` or `Order confirmation email failed` — the shop
   logs every send failure with the reason rather than swallowing it.

**If Gmail rejects the login,** it is almost always one of three things: 2-Step
Verification is off, the App Password was pasted with its spaces, or `SMTP_USER`
is not the same address as `SMTP_FROM_ADDRESS`.

**Gmail sends about 500 messages a day** on a free account and puts its own
address on everything. That is fine for a shop taking a handful of orders. Once
it is busier, a transactional provider (Resend, SendGrid, Mailgun) sends from
your own domain and will not land in spam as readily — and switching is only
these same six variables pointed somewhere else.

### Locked out of the admin panel

Skip email entirely and set the password directly against the database:

```bash
npm run admin:password                                  # list admin accounts
npm run admin:password -- you@example.com 'new-password'  # set one
```

Local development only — it needs direct DB access and prints the account list.

## Payments (Stripe)

**Online payment is switched off, and the shop takes cash on delivery instead.**
Nothing on the storefront points at Stripe: the bag's Checkout button goes to
`/[lang]/checkout`, which posts to `/place-order` and records the order unpaid.
The `STRIPE_*` variables can stay empty and everything works.

The Stripe path has not been deleted. `/checkout-session` and `/stripe-webhook`
are both still here and still correct — they set `paymentMethod: 'stripe'` on the
orders they create, so the two kinds stay distinguishable. Turning payments back
on means pointing the bag's button at `/checkout-session` again (in
`src/components/cart/CheckoutButton.tsx`) and filling in the keys below; it does
not mean rebuilding the checkout.

Note that the two flows collect the delivery address differently, and deliberately:
Stripe collects free-text address fields on its own hosted page and charges the flat
rate from Site Settings, while `/place-order` uses the governorate list and its
per-destination charges. A shop that goes back to Stripe gives up per-governorate
pricing unless that route is reworked to pass the chosen governorate through.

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

## Merchandising the home page

Two controls, both optional, and a shop that uses neither gets the home page it
had before they existed.

**Shop → Collections** is where the groups live. A collection is a title, a
photo, a one-line description, and a list of products *you pick and order by
hand* — which is what makes it different from a Category. A category is what a
product **is** and every product wants one; a collection is what the shop wants
to **say** this week. Each one gets its own page at `/[lang]/collections/<slug>`
whether or not it appears on the home page.

Then:

| To do this | Set this |
|---|---|
| Put a collection's products at the top of the home page | **Site Settings → Home page → Featured collection**, plus how many to show |
| Put a photo card on the home page that opens a collection | Tick **Show on the home page** on the collection itself; **Card order** sets the sequence |

Making one takes about a minute:

1. **Shop → Collections → Create New.** Title it, upload a landscape photo,
   and drag in the products you want.
2. Tick **Show on the home page** if you want a photo card for it.
3. For the leading product row, open **Site Settings → Home page** and pick it
   under **Featured collection**.

Both blocks are hidden as soon as a shopper searches or ticks a filter, and on
page 2 onwards. Somebody who typed "hoodie" is asking a question, and burying
the answer under a sale banner is not an answer. The featured row sits *above*
the catalogue rather than replacing it, because this site has no separate
`/shop` route — the home page's grid **is** the catalogue, and swapping it out
would leave nowhere to browse everything.

A collection with no products still has a page, and says so — you can put a card
up before you have decided what goes in it. A collection with no photo renders
as type on a plain panel rather than a broken frame.

## Working orders while payments are off

An order arrives as a **request**, not a sale. The flow it takes:

1. The shopper fills in `/[lang]/checkout` and the order is written with status
   **Awaiting confirmation**. Its items are deducted from stock immediately —
   without a payment gate the alternative is selling the last shirt five times
   and finding out on the fifth phone call.
2. Both emails go out. Yours has the phone number as a `tel:` link and a button
   into `/admin`.
3. You call, then move the order along: **Confirmed by phone → Out for delivery
   → Delivered**, with **Paid** for when the courier hands the money over.
4. **Cancelling an order puts its items back in stock automatically.** That is
   the safety net for step 1 — cancellations are routine here, and without it
   the shop's stock would drain one abandoned order at a time. It is driven by
   the read-only `Items deducted from stock` flag in the order's sidebar, so
   cancelling twice cannot double-count, and cancelling an order that never
   deducted anything cannot invent stock. Un-cancelling does **not** re-deduct;
   adjust the product's stock yourself if you revive an order.

### Delivery charges

**Shop → Governorates** holds all 27, each with a charge, an optional delivery
time shown to the shopper, and a **Deliver here** switch. Switch one off and it
disappears from the checkout dropdown rather than quoting a price you can't
honour. The two offers in **Site Settings → Offers** still apply on top: free
delivery over a threshold overrides the governorate's charge entirely, and the
flat *fallback* charge there is only used before a governorate has been picked —
which is why the bag page says "calculated at checkout" rather than naming a
figure it would have to walk back.

> The delivery charges are in **the same currency as your product prices**, which
> is US dollars throughout this project. If you switch the store to Egyptian
> pounds, the governorate charges are one of the places to change.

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
    (frontend)/         # storefront: shop, product pages, collections, cart, checkout, order-confirmed
    (payload)/          # Payload admin + REST/GraphQL routes (generated)
    place-order/        # POST — records a cash-on-delivery order and emails both parties
    checkout-session/   # POST — creates a Stripe Checkout Session (unused while payments are off)
    stripe-webhook/     # POST — Stripe webhook, marks orders paid
  collections/          # Users, Media, Categories, Products, Collections, Orders, Customers, Governorates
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
- [x] **Phase 6** — Delivery by governorate, cash-on-delivery checkout, order email to shopper and shop
- [x] **Phase 7** — Curated collections, featured products and photo cards on the home page
