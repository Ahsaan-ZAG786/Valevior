# Putting VALEVOIR online

This guide was written from the project's requirements and the hosts' public documentation. It has **not** been run end to end on a live host, so do the test order in step 9 before you announce the shop.

## 1. Where to host (choose one)

| Option | Good for | Watch out for |
|---|---|---|
| **Railway** (recommended to start) | One place for the app and the database. Always-on Node server, so big image uploads work. Pricing checked Nov 2026: Hobby $5/month including $5 of usage; a small app with a database is typically about $10/month. | Billing is usage-based; set a spending alert. |
| Render, DigitalOcean, Hetzner (or any VPS) | Same idea as Railway; a VPS is cheapest but you maintain it yourself. | VPS: you handle updates, backups and security. |
| Vercel | Easy deploys. | The free **Hobby** plan is for non-commercial use only, so a shop needs the paid Pro plan. Vercel Functions also reject requests over **4.5 MB**, so image uploads above that fail (the admin allows up to 8 MB per image). You also need a separate database (e.g. Neon). Only choose it if you keep uploads small. |

You also need:
- **Cloudinary** (or a server disk that survives restarts) for product images. Its Free plan gives 25 credits a month (about 25 GB of storage, or the same amount of bandwidth) and the app's 8 MB / 50 MB upload limits fit inside Cloudinary's Free limits (10 MB image, 100 MB video).
- A **domain name** (for example valevoir.co.uk) from any registrar.
- A way to take payment (see section 6).

## 2. Accounts to create
GitHub (to hold the code), your hosting account, Cloudinary, and your domain registrar.

## 3. Get the code ready
1. Unzip `valevoir-final.zip`. Put the `valevoir` folder in a new **private** GitHub repository (`.env` is already excluded; never upload secrets).
2. On your computer run `npm install`, copy `.env.example` to `.env` and fill it in (you will use this `.env` once, to prepare the live database).

## 4. Create the live database and the app (Railway example)
1. New project > add **PostgreSQL**. Note its **public** connection URL (Railway shows it in the database's variables or connect tab).
2. In the same project add a service from your GitHub repo. Railway detects Next.js. Build command `npm run build`, start command `npm start` (the defaults are fine).
3. In the app service's **Variables**, add:
   - `DATABASE_URL` : the database URL (Railway can reference the database service's URL instead of pasting it)
   - `AUTH_SECRET` : run `openssl rand -base64 32` and paste the result
   - `STORAGE_DRIVER` = `cloudinary`, plus `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` from your Cloudinary dashboard
   - `DATABASE_POOL_MAX` = `10`
4. Deploy. The site will start, but the database is still empty (next step).

## 5. Create the tables and your admin account (once, from your computer)
Put the database's **public** URL into your local `.env` as `DATABASE_URL`, then run:
```
npx prisma migrate deploy
npm run db:seed
```
(`db:seed` needs `ADMIN_SEED_EMAIL` and a password of 12+ characters in `.env`; it also creates the 10 collections.) Afterwards delete the password line and keep `.env` private. Run `npx prisma migrate deploy` again whenever an update adds a migration. The latest feature migration is `20261208000000_store_modules`.
Skip `npm run db:seed-demo` on the live shop (or delete the demo products before launch).

## 6. Payments and order emails
- This version intentionally does **not** connect a payment gateway. No card transaction is attempted and the payment webhook endpoint returns HTTP 410.
- Checkout orders start Pending. An owner/admin may manually mark the demo payment status Success; this is not evidence that money was received.
- The card form is a demo-only interface. Cardholder name, number, expiry and CVC are not sent to the backend or stored. Never ask customers to enter real card details into this demo form.
- Optional order emails use Resend. Set `RESEND_API_KEY`, `EMAIL_FROM` on a verified sender domain, and optionally `ADMIN_NOTIFICATION_EMAIL`. If not configured, email is skipped.
- Selling to UK customers also brings UK consumer-law, returns, data-protection and (above the threshold) VAT duties. Get the policy pages written or reviewed properly.

## 7. Domain and HTTPS
Add your domain in the host's settings and create the DNS record it asks for at your registrar. HTTPS is issued automatically by the host. Admin sign-in only works over HTTPS (cookies are Secure in production). Then open `https://your-domain/admin`.

## 8. Fill the shop
Admin > Settings: store details, delivery charge, tax (only if you charge it; confirm the rate with your accountant) and the payment message. Then add products, images, collections.

## 9. Test before you announce
Place a test order on the live shop, check it in Admin > Orders, mark it paid, then cancel it and confirm the stock returns. Upload a product image (this tests Cloudinary). Check the shop on a phone.

## 10. Keep it healthy
- Turn on automatic database backups with your provider and practise one restore.
- Set a monthly spending alert on the host.
- Updating: replace the code, run `npm install`, run `npx prisma migrate deploy` against the live database, redeploy.
- `npm run media:cleanup` lists uploaded files that nothing uses (add `--delete` to remove them).
- If you ever run more than one copy of the app, the login and checkout rate limits become per copy; move them to a shared store.

## Known limits of this version
Gateway payments are intentionally disabled. Transactional emails are optional and require Resend configuration. The project includes discounts, customers, analytics, theme editor, page/blog CMS, media library, collections, SEO routes, order emails, delivery zones and advanced order management. See `README.md` and `docs/MODULES.md`.
