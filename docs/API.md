# API reference

All `/api/admin/*` routes require a signed-in admin session. Writes are same-origin checked. Owner/admin-only operations are identified below. Money is integer pence.

## Storefront

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/store/catalog` | Active products and published collections |
| GET | `/api/store/products/:handle` | One active product |
| GET | `/api/store/config` | Store, delivery, tax and manual payment wording |
| GET | `/api/store/theme` | Published theme configuration only |
| POST | `/api/store/checkout` | Creates Pending order; optional `discountCode`; never receives card fields |
| POST | `/api/webhooks/payments` | Disabled intentionally; returns HTTP 410 |
| POST | `/api/store/demo-pay` | Legacy automatic demo-pay endpoint disabled; returns HTTP 410 |

Checkout body: `email, name, phone?, shipping, billing?, items[{variantId,quantity}], idempotencyKey, marketingOptIn?, discountCode?`. Prices, stock, discount eligibility, delivery zone and tax are recomputed server-side. The response includes order reference and total. Payment starts as `UNPAID` (shown as Pending).

## Orders

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/admin/orders` | Filter/search orders |
| GET | `/api/admin/orders/export` | CSV export |
| GET | `/api/admin/orders/:id` | Order details, payments, refunds and timeline |
| POST | `/api/admin/orders/:id/actions` | Status, demo Success, fulfilment, cancel, note and tracking actions |
| POST | `/api/admin/orders/:id/items` | Edit quantities on eligible unpaid/unfulfilled orders; stock is adjusted |
| POST | `/api/admin/orders/:id/refunds` | Record partial/full demo refund; no money transfer |

`mark_paid` means **manual demo Success**, not proof of money received. Full and partial refund records are also demo-only.

## Admin modules

| Method | Route | Purpose |
|---|---|---|
| GET/POST | `/api/admin/discounts` | List/create discount codes (owner/admin create) |
| PATCH/DELETE | `/api/admin/discounts/:id` | Update/deactivate/delete unused code (owner/admin) |
| GET | `/api/admin/customers` | Search customer directory |
| PATCH | `/api/admin/customers/:id` | Update customer notes/contact preferences |
| GET | `/api/admin/analytics?days=7\|30\|90\|365` | Sales/order report |
| GET | `/api/admin/analytics/export?days=...` | Analytics CSV export |
| GET/PUT | `/api/admin/theme` | Read/save theme (owner/admin save) |
| GET/POST | `/api/admin/pages` | List/create CMS pages |
| PATCH/DELETE | `/api/admin/pages/:id` | Edit/delete page |
| GET/POST | `/api/admin/blog` | List/create blog posts |
| PATCH/DELETE | `/api/admin/blog/:id` | Edit/delete blog post |
| GET/POST | `/api/admin/collections` | List/create collections |
| PATCH/DELETE | `/api/admin/collections/:id` | Edit/delete collections |
| GET/POST | `/api/admin/media` | List/upload media |
| PATCH/DELETE | `/api/admin/media/:id` | Update alt/folder or delete unused media |
| POST | `/api/admin/media/folders` | Create media folder |
| GET/POST | `/api/admin/delivery-zones` | List/create postcode delivery zones |
| PATCH/DELETE | `/api/admin/delivery-zones/:id` | Update/delete delivery zone |
| GET | `/api/admin/products/options` | Active product IDs/titles for selectors |

Existing product, inventory, settings and invoice routes remain available.

## SEO pages

- `/products/:handle`
- `/collections/:handle`
- `/pages/:handle`
- `/blog/:handle`
- `/sitemap.xml`
- `/robots.txt`

Product/collection/page/blog metadata is generated server-side. Draft content is not public; scheduled content is public once its publish time has passed.

## Email

If `RESEND_API_KEY` and `EMAIL_FROM` are configured, transactional email is sent through Resend's REST API. Optional `ADMIN_NOTIFICATION_EMAIL` receives new-order notifications. If these values are missing, sends are skipped.
