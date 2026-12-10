
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  guard,
  safely,
  HttpError,
} from "@/lib/apiAuth";
import { db } from "@/lib/db";
import {
  getSetting,
  totals,
} from "@/lib/settings";

const input = z.object({
  items: z.array(
    z.object({
      itemId: z.string().min(1),
      quantity: z.number().int().min(0).max(20),
    })
  ).min(1).max(50),
});

export async function POST(
  req: Request,
  ctx: { params: Promise<{ id: string }> }
) {
  const { id } = await ctx.params;

  const g = await guard(req);
  if (g.res) return g.res;

  return safely(async () => {
    const data = input.parse(await req.json());

    // Reject duplicate order item IDs.
    const ids = data.items.map((item) => item.itemId);

    if (new Set(ids).size !== ids.length) {
      throw new HttpError(
        "Duplicate order items are not allowed.",
        422
      );
    }

    const [tax, defaultDelivery] = await Promise.all([
      getSetting("tax"),
      getSetting("delivery"),
    ]);

    const result = await db.$transaction(
      async (tx) => {
        // Prevent simultaneous edits to the same order.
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
          order.paymentStatus !== "UNPAID" ||
          order.fulfilment !== "UNFULFILLED" ||
          !["PENDING", "CONFIRMED"].includes(order.status)
        ) {
          throw new HttpError(
            "Only unpaid, unfulfilled orders can be edited.",
            409
          );
        }

        const updates = new Map(
          data.items.map((item) => [
            item.itemId,
            item.quantity,
          ])
        );

        // Every submitted item must belong to this order.
        if (
          [...updates.keys()].some(
            (itemId) =>
              !order.items.some((item) => item.id === itemId)
          )
        ) {
          throw new HttpError(
            "One of the order lines does not exist.",
            422
          );
        }

        let subtotal = 0;

        // Update quantities and inventory safely.
        for (const item of order.items) {
          const next =
            updates.get(item.id) ?? item.quantity;

          const delta = next - item.quantity;

          if (delta > 0 && item.variantId) {
            const variant = await tx.variant.findUnique({
              where: { id: item.variantId },
              select: {
                id: true,
                trackStock: true,
                allowBackorder: true,
              },
            });

            if (!variant) {
              throw new HttpError(
                "A product variant no longer exists.",
                409
              );
            }

            if (variant.trackStock) {
              const stockUpdate = await tx.variant.updateMany({
                where: {
                  id: variant.id,
                  ...(variant.allowBackorder
                    ? {}
                    : { stock: { gte: delta } }),
                },
                data: {
                  stock: { decrement: delta },
                },
              });

              if (!stockUpdate.count) {
                throw new HttpError(
                  "Not enough stock for the increased quantity.",
                  409
                );
              }

              await tx.inventoryMovement.create({
                data: {
                  variantId: variant.id,
                  delta: -delta,
                  reason: "MANUAL_ADJUSTMENT",
                  orderId: id,
                  note: "Order quantity increased.",
                },
              });
            }
          }

          if (delta < 0 && item.variantId) {
            const variant = await tx.variant.findUnique({
              where: { id: item.variantId },
              select: {
                id: true,
                trackStock: true,
              },
            });

            if (variant?.trackStock) {
              await tx.variant.update({
                where: { id: variant.id },
                data: {
                  stock: { increment: -delta },
                },
              });

              await tx.inventoryMovement.create({
                data: {
                  variantId: variant.id,
                  delta: -delta,
                  reason: "MANUAL_ADJUSTMENT",
                  orderId: id,
                  note: "Order quantity reduced.",
                },
              });
            }
          }

          if (next === 0) {
            await tx.orderItem.delete({
              where: { id: item.id },
            });
          } else {
            await tx.orderItem.update({
              where: { id: item.id },
              data: { quantity: next },
            });

            subtotal += item.pricePence * next;
          }
        }

        if (subtotal <= 0) {
          throw new HttpError(
            "An order must contain at least one item.",
            422
          );
        }

        // Recalculate the original discount.
        let discountPence = 0;
        let freeDelivery = false;

        if (order.discountId) {
          const discount = await tx.discount.findUnique({
            where: { id: order.discountId },
          });

          if (discount) {
            if (
              discount.minSubtotalPence !== null &&
              subtotal < discount.minSubtotalPence
            ) {
              discountPence = 0;
            } else if (discount.type === "FREE_DELIVERY") {
              freeDelivery = true;
            } else {
              const currentItems = await tx.orderItem.findMany({
                where: { orderId: id },
                include: {
                  variant: {
                    include: {
                      product: {
                        include: {
                          collections: {
                            select: {
                              collectionId: true,
                            },
                          },
                        },
                      },
                    },
                  },
                },
              });

              let eligibleSubtotal = 0;

              for (const item of currentItems) {
                if (discount.scope === "ORDER") {
                  eligibleSubtotal +=
                    item.pricePence * item.quantity;
                  continue;
                }

                const product = item.variant?.product;

                if (!product) continue;

                if (
                  discount.scope === "PRODUCTS" &&
                  discount.productIds.includes(product.id)
                ) {
                  eligibleSubtotal +=
                    item.pricePence * item.quantity;
                }

                if (
                  discount.scope === "COLLECTIONS" &&
                  product.collections.some((collection) =>
                    discount.collectionIds.includes(
                      collection.collectionId
                    )
                  )
                ) {
                  eligibleSubtotal +=
                    item.pricePence * item.quantity;
                }
              }

              if (discount.type === "PERCENTAGE") {
                discountPence = Math.min(
                  eligibleSubtotal,
                  Math.round(
                    eligibleSubtotal *
                    (discount.valuePct ?? 0) / 100
                  )
                );
              } else if (discount.type === "FIXED") {
                discountPence = Math.min(
                  eligibleSubtotal,
                  discount.valuePence ?? 0
                );
              }
            }
          }
        }

        // Recalculate delivery using the original delivery zone.
        let delivery = defaultDelivery;

        if (order.deliveryZoneId) {
          const zone = await tx.deliveryZone.findUnique({
            where: { id: order.deliveryZoneId },
          });

          if (zone) {
            delivery = {
              label: zone.name,
              flatPence: zone.pricePence,
              freeOverPence: zone.freeOverPence,
            };
          }
        }

        const discountedSubtotal = Math.max(
          0,
          subtotal - discountPence
        );

        const effectiveDelivery = freeDelivery
          ? {
              ...delivery,
              flatPence: 0,
              freeOverPence: 0,
            }
          : delivery;

        // Use the same calculation as checkout.
        const calculated = totals(
          discountedSubtotal,
          effectiveDelivery,
          tax
        );

        const totalPence = Math.max(
          0,
          calculated.total
        );

        // Persist all recalculated totals.
        await tx.order.update({
          where: { id },
          data: {
            subtotalPence: subtotal,
            discountPence,
            deliveryPence: calculated.delivery,
            taxPence: calculated.tax,
            totalPence,
          },
        });

        await tx.orderEvent.create({
          data: {
            orderId: id,
            actorId: g.user.id,
            type: "ORDER_EDITED",
            message:
              `Order items updated by ${g.user.name}. ` +
              `New total £${(totalPence / 100).toFixed(2)}.`,
          },
        });

        return {
          ok: true,
          totalPence,
          subtotalPence: subtotal,
          discountPence,
          deliveryPence: calculated.delivery,
          taxPence: calculated.tax,
        };
      },
      {
        maxWait: 10000,
        timeout: 30000,
      }
    );

    return NextResponse.json(result);
  });
}
