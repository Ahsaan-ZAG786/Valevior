
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  guard,
  safely,
  HttpError,
} from "@/lib/apiAuth";
import { db } from "@/lib/db";
import {
  CAN_REFUND,
  orderRef,
} from "@/lib/orders/ref";
import {
  sendStoreEmail,
  escapeEmail,
} from "@/lib/email";

const input = z.object({
  amountPence: z.number().int().min(1).max(100_000_000),
  note: z.string().trim().max(500).optional(),
  restock: z.boolean().default(false),
});

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;

  const g = await guard(req, ["OWNER", "ADMIN"]);
  if (g.res) return g.res;

  return safely(async () => {
    const data = input.parse(await req.json());

    const result = await db.$transaction(
      async (tx) => {
        // Serialize refunds for this order.
        await tx.$queryRaw`
          SELECT id
          FROM "Order"
          WHERE id = ${id}
          FOR UPDATE
        `;

        const order = await tx.order.findUnique({
          where: { id },
          include: { items: true },
        });

        if (!order) {
          throw new HttpError("Order not found.", 404);
        }

        if (
          !["PAID", "PARTIALLY_REFUNDED"].includes(
            order.paymentStatus
          )
        ) {
          throw new HttpError(
            "Only successful demo payments can be refunded.",
            409
          );
        }

        if (!CAN_REFUND.includes(order.status)) {
          throw new HttpError(
            "This order cannot be refunded in its current status.",
            409
          );
        }

        if (
          order.totalPence <= 0 ||
          order.refundPence < 0 ||
          order.refundPence > order.totalPence
        ) {
          throw new HttpError(
            "The order refund balance is invalid.",
            409
          );
        }

        const remaining =
          order.totalPence - order.refundPence;

        if (data.amountPence > remaining) {
          throw new HttpError(
            `Refund exceeds the remaining amount of £${(
              remaining / 100
            ).toFixed(2)}.`,
            422
          );
        }

        const full = data.amountPence === remaining;

        // Restocking is deliberately restricted to the
        // final refund so the same items cannot be restored twice.
        if (data.restock && !full) {
          throw new HttpError(
            "Restocking is available only with the final refund.",
            422
          );
        }

        if (data.restock) {
          for (const item of order.items) {
            if (!item.variantId || item.quantity <= 0) {
              continue;
            }

            const variant = await tx.variant.findUnique({
              where: { id: item.variantId },
              select: {
                id: true,
                trackStock: true,
              },
            });

            if (!variant?.trackStock) {
              continue;
            }

            await tx.variant.update({
              where: { id: variant.id },
              data: {
                stock: {
                  increment: item.quantity,
                },
              },
            });

            await tx.inventoryMovement.create({
              data: {
                variantId: variant.id,
                delta: item.quantity,
                reason: "ORDER_REFUNDED",
                orderId: id,
                note: `Final refund for ${orderRef(order.number)}`,
              },
            });
          }
        }

        // Preserve every refund as an individual record.
        const refund = await tx.orderRefund.create({
          data: {
            orderId: id,
            amountPence: data.amountPence,
            note: data.note || null,
            restocked: data.restock,
          },
        });

        // This is a demo record, not a real payment transaction.
        await tx.payment.create({
          data: {
            orderId: id,
            provider: "manual-demo-refund",
            status: full
              ? "REFUNDED"
              : "PARTIALLY_REFUNDED",
            amountPence: data.amountPence,
            testMode: true,
          },
        });

        const newRefundTotal =
          order.refundPence + data.amountPence;

        await tx.order.update({
          where: { id },
          data: {
            refundPence: newRefundTotal,
            paymentStatus: full
              ? "REFUNDED"
              : "PARTIALLY_REFUNDED",
            ...(full ? { status: "REFUNDED" } : {}),
          },
        });

        await tx.orderEvent.create({
          data: {
            orderId: id,
            actorId: g.user.id,
            type: full
              ? "ORDER_REFUNDED"
              : "PARTIAL_REFUND_RECORDED",
            message:
              `Recorded demo refund £${(
                data.amountPence / 100
              ).toFixed(2)}. ` +
              "No money was sent. " +
              `${data.note || ""} ` +
              `${
                data.restock
                  ? "Items returned to stock."
                  : "Stock unchanged."
              }`,
          },
        });

        return {
          ok: true,
          refundId: refund.id,
          full,
          amountPence: data.amountPence,
          refundPence: newRefundTotal,
          remainingPence:
            order.totalPence - newRefundTotal,
          paymentStatus: full
            ? "REFUNDED"
            : "PARTIALLY_REFUNDED",
          restocked: data.restock,
          orderNumber: order.number,
          email: order.email,
        };
      },
      {
        maxWait: 10000,
        timeout: 30000,
      }
    );

    // Email is deliberately outside the database transaction.
    // An email failure must never make an already-recorded
    // refund appear unsuccessful to the admin.
    try {
      await sendStoreEmail(
        result.email,
        `VALEVOIR order ${orderRef(result.orderNumber)} · refund update`,
        `
          <p>Your order refund status has been updated.</p>
          <p>
            Recorded demo refund:
            £${(result.amountPence / 100).toFixed(2)}
          </p>
          <p>
            Total refunded:
            £${(result.refundPence / 100).toFixed(2)}
          </p>
          <p>
            Remaining refundable:
            £${(result.remainingPence / 100).toFixed(2)}
          </p>
          <p>
            Status:
            ${escapeEmail(result.paymentStatus)}
          </p>
          <p>
            This is a manual demo record.
            No money was transferred.
          </p>
        `,
        `refund-update-${result.refundId}`
      );
    } catch (error) {
      console.error(
        "[refund] notification failed:",
        error
      );
    }

    return NextResponse.json({
      ok: true,
      full: result.full,
      refundId: result.refundId,
      amountPence: result.amountPence,
      refundPence: result.refundPence,
      remainingPence: result.remainingPence,
      paymentStatus: result.paymentStatus,
      restocked: result.restocked,
    });
  });
}
