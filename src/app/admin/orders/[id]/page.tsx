
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getOrder } from "@/lib/orders/service";
import { getSetting } from "@/lib/settings";
import { FUL_LABEL, PAY_LABEL, STATUS_LABEL, orderRef } from "@/lib/orders/ref";
import { gbp } from "@/lib/format";
import OrderActions from "@/components/admin/OrderActions";
import OrderAdvancedTools from "@/components/admin/OrderAdvancedTools";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: "Order | VALEVOIR Admin" };
}

type Addr = {
  name?: string;
  phone?: string;
  line1?: string;
  line2?: string;
  city?: string;
  county?: string;
  postcode?: string;
};

function pktDateTime(value: Date | string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Invalid date";

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Karachi",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(date);
}

const Address = ({ a }: { a: Addr | null }) =>
  a ? (
    <address className="addr">
      {[
        a.name,
        a.line1,
        a.line2,
        a.city,
        a.county,
        a.postcode,
        "United Kingdom",
      ]
        .filter(Boolean)
        .map((line, i) => (
          <div key={i}>{line}</div>
        ))}
      {a.phone && <div className="mu">{a.phone}</div>}
    </address>
  ) : (
    <span className="mu">Same as delivery address</span>
  );

export default async function OrderPage(props: {
  params: Promise<{ id: string }>;
}) {
  const params = await props.params;
  const user = await requireAdmin();

  const [o, tax] = await Promise.all([
    getOrder(params.id),
    getSetting("tax"),
  ]);

  if (!o) notFound();

  const ship = o.shippingAddress as Addr;
  const bill = (o.billingAddress as Addr | null) ?? null;

  const included =
    o.subtotalPence + o.deliveryPence - o.discountPence === o.totalPence;

  return (
    <>
      <div className="row between wrap">
        <div>
          <Link href="/admin/orders" className="mu">
            ← Orders
          </Link>

          <h1 className="page-title" style={{ margin: 0 }}>
            Order {orderRef(o.number)}
          </h1>

          <p className="mu">
            {pktDateTime(o.createdAt)} PKT
          </p>
        </div>

        <div className="row gap wrap">
          <span className={"pill pay-" + o.paymentStatus.toLowerCase()}>
            {PAY_LABEL[o.paymentStatus]}
          </span>

          <span className={"pill ful-" + o.fulfilment.toLowerCase()}>
            {FUL_LABEL[o.fulfilment]}
          </span>

          <span className={"pill os-" + o.status.toLowerCase()}>
            {STATUS_LABEL[o.status]}
          </span>

          <a
            className="btn"
            href={`/invoice/${o.id}`}
            target="_blank"
            rel="noreferrer"
          >
            Print invoice
          </a>
        </div>
      </div>

      <div className="order-grid">
        <div>
          {/* ORDER ITEMS */}
          <section className="card">
            <h2>Items</h2>

            <table className="tbl">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="r">Price</th>
                  <th className="r">Qty</th>
                  <th className="r">Total</th>
                </tr>
              </thead>

              <tbody>
                {o.items.map((i) => (
                  <tr key={i.id}>
                    <td>
                      {i.title}
                      <br />
                      <small className="mu">
                        {i.sku || "No SKU"}
                      </small>
                    </td>

                    <td className="r">{gbp(i.pricePence)}</td>
                    <td className="r">{i.quantity}</td>
                    <td className="r">
                      {gbp(i.pricePence * i.quantity)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <dl className="totals">
              <div>
                <dt>Subtotal</dt>
                <dd>{gbp(o.subtotalPence)}</dd>
              </div>

              <div>
                <dt>Delivery</dt>
                <dd>
                  {o.deliveryPence
                    ? gbp(o.deliveryPence)
                    : "Free"}
                </dd>
              </div>

              {(o.discountPence > 0 || o.discountCode) && (
                <div>
                  <dt>
                    Discount
                    {o.discountCode ? ` (${o.discountCode})` : ""}
                  </dt>
                  <dd>
                    {o.discountPence > 0
                      ? `−${gbp(o.discountPence)}`
                      : "Free delivery"}
                  </dd>
                </div>
              )}

              {o.taxPence > 0 && (
                <div>
                  <dt>
                    {included
                      ? `Includes ${tax.label}`
                      : tax.label}
                  </dt>
                  <dd>{gbp(o.taxPence)}</dd>
                </div>
              )}

              <div>
                <dt>Refunded</dt>
                <dd>{gbp(o.refundPence)}</dd>
              </div>

              <div className="grand">
                <dt>Total</dt>
                <dd>{gbp(o.totalPence)}</dd>
              </div>
            </dl>
          </section>

          {/* REFUND HISTORY */}
          {o.refunds.length > 0 && (
            <section className="card">
              <h2>Refund history</h2>

              <table className="tbl">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Note</th>
                    <th>Restocked</th>
                    <th className="r">Amount</th>
                  </tr>
                </thead>

                <tbody>
                  {o.refunds.map((r) => (
                    <tr key={r.id}>
                      <td>{pktDateTime(r.createdAt)}</td>
                      <td>{r.note || "—"}</td>
                      <td>{r.restocked ? "Yes" : "No"}</td>
                      <td className="r">
                        {gbp(r.amountPence)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          {/* PAYMENT HISTORY */}
          <section className="card">
            <h2>Payments</h2>

            {o.payments.length > 0 ? (
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Provider / Card</th>
                    <th>Status</th>
                    <th className="r">Amount</th>
                  </tr>
                </thead>

                <tbody>
                  {o.payments.map((p) => (
                    <tr key={p.id}>
                      <td>{pktDateTime(p.createdAt)}</td>

                      <td>
                        {p.provider}

                        {p.last4 && (
                          <div className="mu">
                            Card ending •••• {p.last4}
                          </div>
                        )}

                        {p.providerRef && (
                          <small className="mu">
                            {p.providerRef}
                          </small>
                        )}
                      </td>

                      <td>
                        <span
                          className={
                            "pill pay-" + p.status.toLowerCase()
                          }
                        >
                          {PAY_LABEL[p.status]}
                        </span>
                      </td>

                      <td className="r">
                        {gbp(p.amountPence)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="mu">
                No payment records found.
              </p>
            )}
          </section>

          {/* ORDER TIMELINE */}
          <section className="card">
            <h2>Timeline</h2>

            <ol className="timeline">
              {o.events.map((e) => (
                <li key={e.id}>
                  <span className="dot" />

                  <div>
                    <div>{e.message}</div>

                    <small className="mu">
                      {pktDateTime(e.createdAt)} PKT
                      {" · "}
                      {e.actor?.name ?? "System"}
                    </small>
                  </div>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div>
          {/* CUSTOMER */}
          <section className="card">
            <h2>Customer</h2>

            <p>
              <b>{ship.name || o.email}</b>
              <br />

              <a href={`mailto:${o.email}`}>
                {o.email}
              </a>

              {ship.phone && (
                <>
                  <br />
                  {ship.phone}
                </>
              )}
            </p>
          </section>

          {/* DELIVERY ADDRESS */}
          <section className="card">
            <h2>Delivery address</h2>

            <Address a={ship} />

            {(o.carrier || o.trackingNumber) && (
              <p className="mu" style={{ marginBottom: 0 }}>
                Tracking:{" "}
                {[o.carrier, o.trackingNumber]
                  .filter(Boolean)
                  .join(" ")}
              </p>
            )}
          </section>

          {/* BILLING ADDRESS */}
          <section className="card">
            <h2>Billing address</h2>
            <Address a={bill} />
          </section>

          {/* ADVANCED ORDER TOOLS */}
          <OrderAdvancedTools
            id={o.id}
            items={o.items.map((i) => ({
              id: i.id,
              title: i.title,
              quantity: i.quantity,
              pricePence: i.pricePence,
            }))}
            totalPence={o.totalPence}
            refundPence={o.refundPence}
            paymentStatus={o.paymentStatus}
            editable={
              o.paymentStatus === "UNPAID" &&
              o.fulfilment === "UNFULFILLED" &&
              ["PENDING", "CONFIRMED"].includes(o.status)
            }
            canRefund={
              user.role !== "STAFF" &&
              ["PAID", "PARTIALLY_REFUNDED"].includes(
                o.paymentStatus
              ) &&
              !["CANCELLED", "REFUNDED"].includes(o.status)
            }
          />

          {/* ORDER ACTIONS */}
          <OrderActions
            o={{
              id: o.id,
              status: o.status,
              paymentStatus: o.paymentStatus,
              fulfilment: o.fulfilment,
              carrier: o.carrier ?? "",
              trackingNumber: o.trackingNumber ?? "",
            }}
            canMoney={user.role !== "STAFF"}
          />
        </div>
      </div>
    </>
  );
}
