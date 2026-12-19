# Tekmetric Lite — Landing Page

Marketing site for **Tekmetric Lite**, a parts & inventory system for independent auto repair shops.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack, React 19)
- [Tailwind CSS v4](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com) components (Radix primitives) in `src/components/ui`
- [lucide-react](https://lucide.dev) icons

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Shop app (`/app`)

**Everyday flow:** press **New job order** (top right, on every page) → pick the vehicle by plate, VIN or customer name, or add a new one → enter the job. When the work is done, mark it complete and press **Invoice** (on Pending jobs, or **Create invoice** on the Invoices page).


- **Dashboard** (`/app`) — shop-control board: open jobs, waiting-on-parts, ready-to-invoice and unpaid totals up top; **Bays** (in-progress jobs as bay cards with stage), **Queue** (all uninvoiced jobs, oldest first, complete/invoice/estimate in one tap), **Parts** (waiting on parts, order from here) and **Invoices** (ready + unpaid) tabs.
- **Vehicle finder** (`/app/finder`) — search by license plate or VIN (partial matches, e.g. last 6 of the VIN). Add a new vehicle when there's no match; **Decode** fills year/make/model (plus drivetrain and car/SUV/truck type when reported) from the VIN via the free [NHTSA vPIC API](https://vpic.nhtsa.dot.gov/api/). Year, make and model are dropdowns (37 common makes, models per make, each with an **Other** free-text choice); drivetrain and vehicle type feed the menu estimator's SUV/truck/AWD time adjustments.
- **Pending jobs** (`/app/jobs`) — every job not yet invoiced, across all vehicles, oldest first. Filter by status or technician, search by plate/customer, mark jobs complete or invoice them in one click.
- **Vehicle page** (`/app/vehicles/[id]`) — customer details and job history. Add jobs with labor and parts lines, mark them complete, then select completed jobs to **create an invoice**.
- **Order parts** — on any working job (vehicle page or Pending jobs), opens your parts vendors with that job's vehicle filled in, copies the VIN for the vendor's lookup, and tracks the job's parts: **Needs parts → Parts ordered (vendor, PO/ETA) → Received**. Pending jobs has a **Waiting on parts** filter.
- **Parts vendors** (`/app/vendors`) — your dealers' websites, account numbers, phones and reps, plus a search across all of them. The common dealers (NAPA, AutoZone, O'Reilly, Advance, RockAuto) come with search links pre-filled, so **Order parts** opens that vehicle's part search directly; existing vendor rows without a search link get theirs filled in automatically, without overwriting a link you set. For your own dealer, search their site for `brakepads` and paste the resulting link into the vendor's **Search link**; the app turns it into a template (placeholders: `{q}` = vehicle + part, `{part}`, `{year}`, `{make}`, `{model}`, `{vin}`). WorldPac needs its speedDIAL login, so it opens the site with the VIN copied. Vendor sites open in a new tab — they can't be embedded.
- **Estimate** (`/app/vehicles/[id]/estimate`) — Mitchell-style printable estimate for the vehicle's
  open jobs: customer, vehicle, labor hours × rate and parts lines per job, subtotal, tax and
  estimated total, with a customer signature line. Reach it from the **Estimate** button on the
  vehicle page (all open jobs) or on a single job card (`?jobs=<jobId>`).
- **Invoices** (`/app/invoices`) — list with payment status; each invoice is printable / savable as PDF and can be marked paid.
- **Menu jobs** (`/app/menu`) — the shop's own canned-job library with standard times (not a
  Mitchell/MOTOR guide): brakes, exhaust, tires, maintenance. In the job dialog, tap a menu job and
  labor + parts fill in; SUV/truck/AWD add time, rust/seized adds 15%, and overlapping jobs
  (pads + rotors) bill the reduced overlap time. Hours stay editable; edit times/prices on the Menu page.
- **Customer approval link** — **Approval link** on the vehicle/estimate page creates a public,
  unguessable link (`/estimate/<token>`, 30 days, only the token's hash is stored) to copy or send by
  WhatsApp. The customer sees the estimate in English/Spanish, types their name, and approves/declines
  each job; the decision, name and time show on the job card and dashboard. Creating a new link
  revokes the vehicle's older links.
- **Inspection & photos (DVI-lite)** — on each job card: checklist (tires, brakes, battery, fluids,
  lights, exhaust — OK / attention / repair now, with notes) plus photos. Photos are shrunk in the
  browser to max 1200px JPEG and stored in Postgres (max 12 per job), so no storage bucket setup is
  needed. Checklist and photos show on the customer approval link.
- **Spanish** — estimate, approval page and dashboard labels toggle EN/ES with the Español button.

> 🔐 **Shop login:** set `SHOP_PASSWORD` (in `.env.local`, and in Vercel → Settings → Environment
> Variables) and `/app` requires that one shared shop password. Logins last 30 days; changing
> `SHOP_PASSWORD` signs everyone out. If it is not set the shop stays open and shows a warning
> banner — only leave it unset for local development.

## Database (Supabase / Postgres)

The backend uses [Drizzle ORM](https://orm.drizzle.team) with Postgres — e.g. [Supabase](https://supabase.com). Pages read data on the server (`src/lib/shop/queries.ts`) and changes go through Server Actions (`src/app/app/actions.ts`), which validate every input.

**Connect Supabase:**

1. In your Supabase project, click **Connect** and copy the **Transaction pooler** URI (host `…pooler.supabase.com`, port `6543`). Don't use the direct `db.….supabase.co` string on Vercel — it's IPv6-only and Vercel can't reach it.
2. Replace `[YOUR-PASSWORD]` with your database password.
3. Set it as `DATABASE_URL` — in `.env.local` for local development, and in Vercel → Settings → Environment Variables (then redeploy).

**Or use Vercel's Supabase integration** (Vercel → Storage / Integrations → Supabase → connect to this project). It sets `POSTGRES_URL` and friends automatically; the app uses `POSTGRES_URL` when `DATABASE_URL` isn't set (`DATABASE_URL` wins if both exist). Redeploy after connecting.

**Tables are created while deploying:** `npm run build` runs `scripts/migrate.mjs` first (skipped when no database is configured), so visitors never wait for database setup. Run it by hand with `npm run db:migrate`. If it couldn't run, the app sets up the tables on the first visit instead.

**Slow pages?** Open **`/app/status`**. It measures the round-trip time to the database and, if your Vercel Function Region is far from your Supabase region, tells you which region to pick (Vercel → Settings → Functions → Function Region, then redeploy). If the database doesn't answer within 8 s, the app shows an error page instead of loading forever.

In development the app also creates its tables on the first request (migrations in `drizzle/`). Every table has **row level security enabled with no policies**, so Supabase's public Data API (anon key) can't read or change shop data; the app's server connection bypasses RLS. If something is misconfigured, `/app` shows a setup page explaining what to fix.

Set `SEED_SAMPLE_DATA=true` to fill an *empty* database with demo vehicles and vendors. Real shops can add common parts dealers from the Vendors page in one click.

Changing the schema (`src/db/schema.ts`):

```bash
npm run db:generate   # create a new migration in drizzle/
npm run db:studio     # browse the data
```

Shop name, address, labor rate and tax rate live in `src/lib/shop/settings.ts`.

## Structure

```
src/
  app/
    globals.css       # Theme tokens (shadcn CSS variables, ignition-orange brand)
    layout.tsx        # Fonts, metadata, dark theme
    page.tsx          # Composes the landing sections
    app/              # Shop app routes + Server Actions (actions.ts)
drizzle/              # SQL migrations
  components/
    ui/               # shadcn/ui primitives (button, card, badge, tabs, accordion…)
    landing/          # Page sections: navbar, hero, features, pricing, faq, footer…
    shop/             # Shop app: finder, pending jobs, vehicle page, job dialog, invoices
  db/                 # Drizzle schema + database connection
  lib/
    shop/             # Shop data: types, queries, money, VIN helpers, sample data
    utils.ts          # cn() helper
```

Add more shadcn components with `npx shadcn@latest add <component>`.
