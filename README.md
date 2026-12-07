# Асторија — online store

Web store of the Astorija printing house (Свети Николе, since 2001): product
catalogue with category pages, cart with cash-on-delivery checkout (with the
customer's own design files), order tracking, reviews, a gallery of printed
work, a rule-based chat helper, and an admin panel.

Live: https://astorija.netlify.app

| | |
|---|---|
| Framework | Next.js 16 (App Router, `src/`), React 19, MUI 9 — plain JavaScript |
| Database, auth, files | Supabase (Postgres + RLS, admin login, private storage bucket for order files) |
| Product photos | Cloudinary (delivered as WebP/AVIF at display size, `src/lib/images.js`) |
| Email | EmailJS (contact form + new-order email to the owner) |
| Hosting | Netlify, auto-deploys from `master` on GitHub |
| CI | GitHub Actions: lint on every push, keep-alive ping every 3 days, weekly encrypted DB backup |

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000 — uses the database in .env.local (the LIVE one)
npm run lint
```

To test against a **local** database instead (safe for test orders, reviews …):

```bash
npx supabase start -x studio,imgproxy,logflare,vector,realtime,edge-runtime,inbucket,supavisor,postgres-meta
npx supabase migration up            # apply new migrations to the local copy
# build/start with NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 and the local publishable key
```

## Pages

| Route | |
|---|---|
| `/` | Home: hero, promotions, gallery of shirts, services, customer reviews |
| `/prodavnica` | Store: search, category filter, sorting, 24 products at a time (`?n=48` …) |
| `/prodavnica/[slug]` | Product: photos, quantity options, specs, reviews, related products |
| `/[kategorija]` | Category landing page (`/vizitki`, `/nalepnici` …) — one per category, text in `src/data/categoryPages.js` |
| `/promocii` | Products on sale |
| `/nashi-raboti` | Gallery of printed jobs (`?kategorija=maicki` filters) |
| `/kosnicka` | Cart + checkout: note and design files, terms checkbox (cart lives in localStorage) |
| `/sledenje` | Order tracking by order number + phone |
| `/about`, `/contact`, `/uslovi` | About, contact form, terms of purchase and delivery |
| `/admin/*` | Admin panel (see below); `src/proxy.js` sends signed-out visitors to `/admin/login` |

Also: branded 404 and error pages (`src/app/not-found.js`, `error.js`,
`global-error.js`), share images (`opengraph-image.js` for the site,
products and categories), `sitemap.xml`, `robots.txt`, structured data for
Google (`src/lib/seo.js`).

## Admin panel

Only users in the `admins` table can change anything (Supabase RLS); new
sign-ups are disabled in Supabase.

| Section | What it does |
|---|---|
| Категории, Продукти | Catalogue: up to 8 photos, specs, quantity options, promotions, delivery rules (`products.meta`) |
| Нарачки | Orders, status history, customer note and files (open / download), export to Excel (CSV) |
| Мислења | Approve, hide or delete customer reviews (nothing is public before approval) |
| Наши работи | Gallery of printed jobs: title, text, category, photos |
| Статистика | Visits without cookies: per day, top pages, sources, devices, countries |

## How an order is placed

1. Design files the customer attached are uploaded from the browser to the
   private `order-files` bucket (customers can upload, never read).
2. The cart sends product ids and quantities to the `placeOrder` Server
   Action (`src/app/checkout/actions.js`), which calls the `place_order`
   Postgres function: it validates the customer, reads prices, promotions and
   delivery rules from the database, and writes `orders` + `order_items` in
   one transaction. The browser never decides prices.
3. `add_order_details` saves the note and the file list on the new order.
4. The owner gets an email (EmailJS).

Spam protection: max 5 orders per phone per hour and 30 orders per 10
minutes (database trigger), honeypot fields on checkout, contact and review
forms.

## Database changes (Supabase migrations)

The schema lives in `supabase/migrations/`. Never change tables or policies by
hand in the dashboard — add a migration instead.

```bash
npx supabase migration new <name>     # create an empty migration file
npx supabase migration up             # apply new migrations to the LOCAL copy
npx supabase db push --db-url "<session pooler connection string>"   # apply to LIVE
```

Use the **Session pooler** connection string from Supabase → Connect.
Never run `db reset` with `--linked`: that wipes the live database.

## Deploy

Push to `master` → Netlify builds and publishes. When a change includes a new
migration, run `db push` **before** pushing the code — pages that read a new
table fail until it exists.

## Backups

`.github/workflows/backup.yml` dumps the whole database every Monday,
encrypted with a passphrase, kept 90 days. Setup, download and restore:
[BACKUP.md](BACKUP.md).
