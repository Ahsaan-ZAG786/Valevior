import { NextResponse } from "next/server";
import { fail, guard, safely } from "@/lib/apiAuth";
import { ActionIn, applyAction, getOrder } from "@/lib/orders/service";
import { sendStoreEmail, escapeEmail } from "@/lib/email";
import { orderRef } from "@/lib/orders/ref";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const params = await ctx.params;
  const g = await guard(req); if (g.res) return g.res;
  return safely(async () => {
    const a = ActionIn.parse(await req.json());
    if ((a.action === "refund" || a.action === "mark_unpaid" || a.action === "mark_paid") && g.user.role === "STAFF") return fail("Only an owner or admin can do that.", 403);
    const result = await applyAction(params.id, g.user.id, a);
    if (["mark_paid","set_status","mark_fulfilled","set_tracking"].includes(a.action)) {
      const order = await getOrder(params.id);
      if (order) {
        const name = escapeEmail(String((order.shippingAddress as {name?:string})?.name || "Customer"));
        const status = a.action === "mark_paid" ? "Payment status marked Success" : `Order update: ${order.status.toLowerCase()}`;
        await sendStoreEmail(order.email, `VALEVOIR ${orderRef(order.number)} · ${status}`, `<p>Hello ${name},</p><p>Your order ${escapeEmail(orderRef(order.number))} has been updated.</p><p>Order status: ${escapeEmail(order.status)}<br>Payment status: ${escapeEmail(order.paymentStatus)}</p><p>This website uses manual demo payment status only. No money has been processed or received.</p>`, `order-update-${order.id}-${order.events?.[0]?.id||a.action}`);
      }
    }
    return NextResponse.json(result);
  });
}
