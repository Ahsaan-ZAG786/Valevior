# VALEVOIR acceptance checklist

Run `npm ci`, configure `.env`, then `npx prisma migrate deploy`, `npm run db:seed`, `npm run typecheck` and `npm run build`.

## Checkout and payments
- Add an active in-stock product and place a test order using fake/demo card values only.
- Card number formats in groups of four; expiry formats as `MM/YY`.
- Inspect the network request: cardholder name, card number, expiry and CVC must not be in the request body.
- Confirm the order is Pending in `/admin/payments` and `/admin/orders`.
- Mark it Success in admin; confirm the order status becomes Confirmed and the payment entry says `manual-demo`.
- Confirm the disabled webhook responds with HTTP 410.
- Confirm COD is not offered and no real payment is attempted.

## Discounts
- Create percentage, fixed and free-delivery codes.
- Test product and collection scope, minimum subtotal, start/end date and usage cap.
- Reuse a single-use code twice concurrently; only one checkout should consume the last redemption.
- Confirm invalid/expired/ineligible codes fail without creating an order or reducing stock.

## Customers and analytics
- Place an order and confirm customer record is created/updated.
- Search by name, email and phone; edit notes.
- Compare 7/30/90/365-day analytics with order data. Only manually Success orders should contribute to demo revenue totals.

## Theme and content
- Save and publish theme colours, fonts, announcement and logo URL; verify storefront picks them up.
- Create a draft page/blog post and verify public URL is not accessible.
- Publish content and verify server-rendered page/blog URL, title/description metadata and sitemap entry.
- Schedule a post for the future; verify hidden until publish time and visible afterward.
- Verify unsafe HTML/script/event attributes are removed.

## Media and collections
- Upload JPG/PNG/WebP/GIF and MP4/WebM within limits.
- Create folder, upload into it, move file, update alt text and copy URL.
- Verify deleting media used by a product, variant or blog cover is blocked.
- Create collection, assign products, publish and verify `/collections/:handle` and storefront listing.
- Verify collection sorting modes and SEO fields.

## Orders and delivery
- Create two postcode zones with overlapping prefixes; longest matching prefix should win.
- Confirm fallback delivery settings apply when no zone matches.
- Edit quantity on an unpaid unfulfilled order; check inventory and movement history.
- Confirm edits are blocked after Success or fulfilment.
- Record partial refund and then final refund; verify refund totals and history.
- Confirm no money is transferred and partial restock is blocked; full restock only happens when requested.
- Test tracking, notes, cancellation and status changes.

## Email
- Without Resend variables, checkout and order management should work with no email attempt failure.
- With a verified sender and valid Resend API key, test order confirmation, optional admin notification, order update and refund notification.
- Retry the same event and confirm Resend idempotency key prevents duplicate send.

## Responsive and production checks
- Test admin and storefront at phone/tablet/desktop widths.
- Use persistent storage or Cloudinary for production media.
- Set `APP_BASE_URL` to the real HTTPS domain and verify canonical metadata, sitemap and robots output.
- Review access roles, backup/restore and database migrations before launch.
