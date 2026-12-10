import { NextResponse } from "next/server";
import { fail, safely } from "@/lib/apiAuth";
import { placeOrder } from "@/lib/orders/checkout";
import { sendStoreEmail, escapeEmail } from "@/lib/email";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
// Simple per-instance limit: CHECKOUT_RATE_LIMIT orders (default 10) per IP per hour. Use a shared store (database/Redis) if you run several instances.
const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim();
  const now = Date.now(), recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= (Number(process.env.CHECKOUT_RATE_LIMIT) || 10)) return fail("Too many orders from this connection. Please try again later.", 429);
  return safely(async () => {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") return fail("Invalid request.", 400);
    if ((body as { company?: string }).company) return NextResponse.json({ ok: true }); // honeypot: pretend success, create nothing
    const r = await placeOrder(body);
    if (!r.repeat) hits.set(ip, [...recent, now]);
    if (!r.repeat) {
      const order = await db.order.findUnique({ where: { number: r.number }, include: { items: true } });
      if (order) {
        const lines = order.items.map(i => `<li>${escapeEmail(i.title)} × ${i.quantity}</li>`).join("");
        await sendStoreEmail(order.email, `VALEVOIR order ${r.ref} received`, `<h1>Thank you for your order</h1><p>Your order ${escapeEmail(r.ref)} has been received and is currently <strong>Pending</strong>.</p><ul>${lines}</ul><p>Total: £${(order.totalPence/100).toFixed(2)}</p><p>No payment has been processed. An administrator will review the demo payment status.</p>`, `order-confirmation-${order.id}`);
        if (process.env.ADMIN_NOTIFICATION_EMAIL) await sendStoreEmail(process.env.ADMIN_NOTIFICATION_EMAIL, `New VALEVOIR order ${r.ref}`, `<p>New order ${escapeEmail(r.ref)} has been placed.</p><p>Customer: ${escapeEmail(order.email)}</p><p>Total: £${(order.totalPence/100).toFixed(2)}</p><p>Payment status: Pending (manual demo status only).</p>`, `admin-order-notice-${order.id}`);
      }
    }
    return NextResponse.json({ ref: r.ref, number: r.number, totalPence: r.totalPence, paymentStatus: "UNPAID", message: "No payment has been processed. An administrator will review and manually update the status." }, { status: r.repeat ? 200 : 201 });
  });
}
