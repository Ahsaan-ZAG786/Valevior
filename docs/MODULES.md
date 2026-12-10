# VALEVOIR modules and workflows

## Discounts

Discounts are validated on the server inside the checkout transaction. Codes support percentage, fixed-pence and free-delivery discounts; order, product and collection scopes; minimum subtotal; start/end times; active state and a usage cap. The discount row is locked before checking/incrementing the usage counter to avoid overspending a limited code. Each successful redemption is recorded against its order.

## Customers and analytics

Customer records are created/updated by checkout. Admin can search customers and edit notes/contact preferences. Analytics can be queried for 7, 30, 90 or 365 days. Order volume includes all non-cancelled orders; revenue-style values count only orders manually marked Success and are labelled demo values.

## Content, collections and SEO

Pages and blog posts store sanitised HTML inside JSON content fields. Draft content is private. Published content is public. Scheduled content becomes public when its publish date has passed. Product, collection, page and blog routes are server-rendered and emit metadata. Sitemap entries are generated from active/published/due content.

## Media

Media uploads reuse the existing storage driver. The library stores alt text and optional folder assignments. Deletion is blocked while a file is referenced by a product, variant or blog cover. Local storage requires persistent disk; Cloudinary is recommended for serverless deployments.

## Orders, delivery and refunds

Delivery zones match postcode prefixes, preferring the longest matching prefix; if no zone matches, the default delivery setting is used. Admin can edit quantities only on unpaid, unfulfilled pending/confirmed orders; stock is adjusted transactionally. Partial refunds are internal demo records only. The final full refund can be recorded with optional stock return. No refund money is transferred.

## Email

If `RESEND_API_KEY` and `EMAIL_FROM` are configured, the app sends customer order confirmations, optional admin new-order notices, order-status updates and refund status updates. Resend idempotency keys reduce duplicate sends on retried requests. If credentials are absent, email sends are skipped and the shop remains functional.
