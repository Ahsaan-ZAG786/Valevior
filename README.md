# VALEVOIR

VALEVOIR is a UK home-appliance storefront and admin workspace built with Next.js 16 App Router, React 19, TypeScript, Prisma and PostgreSQL.

## Included modules

| Module | What is implemented |
|---|---|
| Discounts | Percentage, fixed and free-delivery codes; product/collection scope; start/end dates; minimum basket; usage limits; server-side validation and redemption tracking |
| Customers | Customer directory, search, contact details, marketing preference, notes, order count and paid demo-value summary |
| Analytics | 7/30/90/365-day order reporting, manually marked-success demo totals, daily order/revenue data and top products |
| Theme editor | Brand colours, fonts, announcement bar and logo URL; preview and publish toggle; published theme is applied to storefront |
| Pages CMS | Create/edit/delete pages, safe HTML content, draft/published/scheduled publishing, SEO title/description |
| Blog CMS | Create/edit/delete posts, excerpt, cover image from media library, safe HTML content, scheduled publishing and SEO fields |
| Media library | Browse, upload, alt text, folders, move between folders, copy URL and safe deletion checks |
| Collections | Create/edit/delete, assign products, publish/unpublish, sort mode and SEO metadata |
| SEO | Server-rendered product, collection, page and blog URLs; dynamic metadata/canonical tags; `sitemap.xml`; `robots.txt` |
| Order emails | Optional Resend integration for customer confirmation, admin new-order notification, order updates and refund status; disabled until credentials are configured |
| Advanced orders | Edit quantities on eligible unpaid orders, inventory adjustments, tracking, notes, cancellation, partial/full demo refund records and refund history |
| Delivery zones | Postcode-prefix delivery zones with per-zone rates and free-delivery thresholds |

## Payment behaviour (important)

- No payment gateway is connected. The payment webhook endpoint is intentionally disabled.
- Cash on Delivery is not offered.
- Checkout creates a normal order with `Order.status = PENDING` and `PaymentStatus = UNPAID` (shown in the admin UI as **Pending**).
- An owner/admin can manually mark the demo payment status as **Success**. This changes the order's demo status only; it does not collect or verify money.
- Cardholder name, card number, expiry and CVC are browser-only demo fields. They are not included in the checkout request and are never saved in the database. Do not enter real card details.
- The database stores order/customer/shipping details, product line snapshots, discount use and demo payment status. It does not store card details.

## Run locally

Requirements: Node.js 20.9+, PostgreSQL.

```bash
npm ci
cp .env.example .env
# Fill DATABASE_URL and AUTH_SECRET. Set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD for the first owner account.
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Open:
- Storefront: `http://localhost:3000/`
- Admin: `http://localhost:3000/admin`

For an existing database, take a backup before migrating. The new migration is `20261208000000_store_modules`.

## Environment variables

Required:
- `DATABASE_URL`: PostgreSQL connection string
- `AUTH_SECRET`: long random secret for signed sessions

First owner seed:
- `ADMIN_SEED_EMAIL`
- `ADMIN_SEED_PASSWORD` (12+ characters)

Optional:
- `APP_BASE_URL`: public absolute site URL used for metadata and sitemap, e.g. `https://your-domain.example`
- `RESEND_API_KEY`: Resend API key; leave blank to disable transactional email
- `EMAIL_FROM`: sender address on a verified Resend domain
- `ADMIN_NOTIFICATION_EMAIL`: optional admin address for new-order notifications
- `STORAGE_DRIVER=local` or `cloudinary`; see `.env.example` for Cloudinary settings
- `UPLOAD_DIR`: persistent local media directory

Emails are sent through Resend's REST API only when `RESEND_API_KEY` and `EMAIL_FROM` are both configured. Verify your sender domain with Resend before production use. Email sending is optional; checkout and order management work without it.

## Admin routes

- `/admin` — Overview
- `/admin/orders` — Orders, tracking, notes and status changes
- `/admin/payments` — All recent payment-status records; mark Pending as Success (demo only)
- `/admin/products` — Product catalogue and variants
- `/admin/collections` — Collection editor
- `/admin/inventory` — Inventory and movement history
- `/admin/delivery` — Delivery zones
- `/admin/customers` — Customer directory
- `/admin/discounts` — Discount codes
- `/admin/pages` — Pages CMS
- `/admin/blog` — Blog CMS
- `/admin/theme` — Theme editor
- `/admin/media` — Media library
- `/admin/analytics` — Sales and order reports
- `/admin/settings` — Store, delivery and tax settings

## Public SEO routes

- `/products/[handle]`
- `/collections/[handle]`
- `/pages/[handle]`
- `/blog/[handle]`
- `/sitemap.xml`
- `/robots.txt`

The original hash-based storefront experience is preserved at `/storefront/index.html`; product cards now link to server-rendered product URLs when the live catalogue is loaded.

## Security and operational notes

- Admin APIs require a valid session and same-origin writes; privileged mutations are role-checked.
- Server-side checkout recalculates product prices, stock, discount eligibility, delivery and tax.
- Inventory changes are transaction-backed and recorded in the movement log.
- Content HTML is sanitised before saving; public pages render only published or already-due scheduled content.
- Media uploads are content-sniffed, size-limited, and image metadata is stripped during re-encoding. SVG is rejected.
- CSV export neutralises spreadsheet formulas.
- Login and checkout rate limits are per server process; use a shared rate-limit store if horizontally scaling.
- The analytics dashboard labels successful order totals as demo status values, not actual collected revenue.
- The payment webhook returns HTTP 410 by design. Do not configure a payment provider unless the product requirements change.

## Verification

After installation and migration, run:

```bash
npx prisma validate
npm run typecheck
npm run build
```

Then use `docs/TESTING.md` for a manual acceptance checklist. The project source was syntax-checked during this update, but a full Next.js build and database-backed integration test could not be completed in this environment because dependency installation failed. Run the commands above on your machine before deployment.
