"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";
import { useToast } from "./Toast";
import { dateTime, gbp } from "@/lib/format";

const paymentLabel:Record<string,string>={UNPAID:"Pending",PAID:"Success",PARTIALLY_REFUNDED:"Part refunded",REFUNDED:"Refunded",FAILED:"Failed"};
type Row = { id: string; ref: string; createdAt: Date | string; email: string; name: string; paymentStatus: string; totalPence: number; units: number };
export default function PaymentsTable({ rows, canMark = true }: { rows: Row[]; canMark?: boolean }) {
  const router = useRouter(); const toast = useToast(); const [busy, setBusy] = useState<string | null>(null);
  async function markSuccess(id: string) {
    setBusy(id);
    try { await api(`/api/admin/orders/${id}/actions`, "POST", { action: "mark_paid" }); toast("Payment status marked Success. No money was collected."); router.refresh(); }
    catch (e) { toast((e as Error).message, "err"); }
    finally { setBusy(null); }
  }
  if (!rows.length) return <div className="empty"><b>No payment records yet</b><p className="mu">New checkout orders will appear here with Pending status.</p></div>;
  return <div className="card tcard"><table className="tbl ptable"><thead><tr><th>Order</th><th>Date</th><th>Customer</th><th className="r">Items</th><th className="r">Total</th><th>Method</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(o=><tr key={o.id}><td><a href={`/admin/orders/${o.id}`}><b>{o.ref}</b></a></td><td className="nowrap">{dateTime(new Date(o.createdAt))}</td><td>{o.name || "—"}<br/><small className="mu">{o.email}</small></td><td className="r">{o.units}</td><td className="r">{gbp(o.totalPence)}</td><td>Card · demo</td><td><span className={`pill pay-${o.paymentStatus.toLowerCase()}`}>{paymentLabel[o.paymentStatus] || o.paymentStatus}</span></td><td>{o.paymentStatus === "UNPAID" && canMark ? <button className="btn" disabled={busy===o.id} onClick={()=>markSuccess(o.id)}>{busy===o.id ? "Saving…" : "Mark Success"}</button> : <a className="btn" href={`/admin/orders/${o.id}`}>View</a>}</td></tr>)}</tbody></table></div>;
}
