# Stage 3 — Orders and manual demo payment status

This stage is the base order workflow used by the current storefront.

## Behaviour

- Checkout validates the basket and customer/delivery details, rechecks prices and stock server-side, then creates an order with `Order.status = PENDING` and `PaymentStatus = UNPAID`.
- Admin displays `UNPAID` as **Pending**. Owner/admin may manually mark it **Success**. This only changes a demo status and does not prove or collect money.
- The card form is browser-only preview UI. Cardholder name, number, expiry and CVC are not sent to any API and are never saved.
- COD is not offered. No payment gateway is connected.
- `/api/webhooks/payments` and the legacy `/api/store/demo-pay` endpoint return HTTP 410.
- Cancelling an order restores stock using the inventory movement log. Refund actions create internal demo refund records; no money is transferred.
- Order status, fulfilment, tracking, notes, payments and refund history are recorded in the order timeline.

## Current endpoints

- `POST /api/store/checkout`
- `GET /api/admin/orders`
- `GET /api/admin/orders/:id`
- `POST /api/admin/orders/:id/actions`
- `POST /api/admin/orders/:id/items`
- `POST /api/admin/orders/:id/refunds`
- `GET /api/admin/payments` (admin page)

## Operational notes

- Run migrations before testing. Take a database backup before production migration.
- Email notifications are optional and configured separately with Resend variables.
- See `docs/TESTING.md` for acceptance checks and `docs/API.md` for request shapes.
