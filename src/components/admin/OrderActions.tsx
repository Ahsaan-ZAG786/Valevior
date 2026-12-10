
"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CAN_CANCEL,
  CAN_REFUND,
  NEXT_STATUS,
  STATUS_LABEL,
  TERMINAL,
} from "@/lib/orders/ref";
import { api } from "./api";
import { Modal } from "./Modal";
import { useToast } from "./Toast";

type O = {
  id: string;
  status: string;
  paymentStatus: string;
  fulfilment: string;
  carrier: string;
  trackingNumber: string;
};

export default function OrderActions({
  o,
  canMoney,
}: {
  o: O;
  canMoney: boolean;
}) {
  const router = useRouter();
  const toast = useToast();

  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [carrier, setCarrier] = useState(o.carrier);
  const [tracking, setTracking] = useState(o.trackingNumber);
  const [modal, setModal] = useState<null | "cancel" | "refund">(null);
  const [restock, setRestock] = useState(false);

  const next = NEXT_STATUS[o.status] ?? [];
  const [to, setTo] = useState(next[0] ?? "");
  const closed = TERMINAL.includes(o.status);

  // Keep client-side values synchronized after router.refresh().
  useEffect(() => {
    setCarrier(o.carrier);
    setTracking(o.trackingNumber);

    const available = NEXT_STATUS[o.status] ?? [];

    setTo((current) =>
      available.includes(current) ? current : available[0] ?? ""
    );
  }, [o.carrier, o.trackingNumber, o.status]);

  function closeModal() {
    if (busy) return;

    setModal(null);
    setRestock(false);
  }

  async function run(body: Record<string, unknown>, ok: string) {
    if (busy) return;

    setBusy(true);

    try {
      await api(`/api/admin/orders/${o.id}/actions`, "POST", body);

      toast(ok);

      setModal(null);

      if (body.action === "add_note") {
        setNote("");
      }

      if (body.action === "refund") {
        setRestock(false);
      }

      router.refresh();
    } catch (e) {
      toast(
        e instanceof Error ? e.message : "Something went wrong.",
        "err"
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card stack" aria-label="Order actions">
      <h2>Actions</h2>

      {/* ORDER STATUS */}
      {!closed && next.length > 0 && (
        <div className="row gap">
          <select
            value={to}
            onChange={(e) => setTo(e.target.value)}
            aria-label="New status"
            disabled={busy}
          >
            {next.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>

          <button
            className="btn"
            disabled={busy || !to || !next.includes(to)}
            onClick={() =>
              run(
                { action: "set_status", status: to },
                "Status updated."
              )
            }
          >
            {busy ? "Please wait..." : "Update status"}
          </button>
        </div>
      )}

      {/* PAYMENT AND FULFILMENT */}
      {!closed && (
        <div className="row gap wrap">
          {o.paymentStatus === "UNPAID" && canMoney && (
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                run(
                  { action: "mark_paid" },
                  "Marked Success (demo only)."
                )
              }
            >
              Mark Success
            </button>
          )}

          {o.paymentStatus === "PAID" && canMoney && (
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                run(
                  { action: "mark_unpaid" },
                  "Marked as pending."
                )
              }
            >
              Mark as Pending
            </button>
          )}

          {o.fulfilment === "FULFILLED" ? (
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                run(
                  { action: "mark_unfulfilled" },
                  "Marked as unfulfilled."
                )
              }
            >
              Mark as unfulfilled
            </button>
          ) : (
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                run(
                  { action: "mark_fulfilled" },
                  "Marked as fulfilled."
                )
              }
            >
              Mark as fulfilled
            </button>
          )}
        </div>
      )}

      {/* CANCEL AND REFUND */}
      {!closed && (
        <div className="row gap wrap">
          {CAN_CANCEL.includes(o.status) && (
            <button
              className="btn danger"
              disabled={busy}
              onClick={() => setModal("cancel")}
            >
              Cancel order
            </button>
          )}

          {canMoney &&
            CAN_REFUND.includes(o.status) &&
            o.paymentStatus === "PAID" && (
              <button
                className="btn danger"
                disabled={busy}
                onClick={() => setModal("refund")}
              >
                Mark as refunded
              </button>
            )}
        </div>
      )}

      {closed && (
        <p className="mu">
          This order is {STATUS_LABEL[o.status].toLowerCase()}.
          You can still add notes.
        </p>
      )}

      {/* TRACKING */}
      {!closed && (
        <div className="stack">
          <span className="lbl">Tracking</span>

          <div className="two-col">
            <input
              value={carrier}
              maxLength={40}
              placeholder="Carrier"
              aria-label="Carrier"
              disabled={busy}
              onChange={(e) => setCarrier(e.target.value)}
            />

            <input
              value={tracking}
              maxLength={60}
              placeholder="Tracking number"
              aria-label="Tracking number"
              disabled={busy}
              onChange={(e) => setTracking(e.target.value)}
            />
          </div>

          <button
            className="btn"
            disabled={busy}
            onClick={() =>
              run(
                {
                  action: "set_tracking",
                  carrier: carrier.trim(),
                  trackingNumber: tracking.trim(),
                },
                "Tracking saved."
              )
            }
          >
            Save tracking
          </button>
        </div>
      )}

      {/* INTERNAL NOTES */}
      <div className="stack">
        <label className="lbl" htmlFor="order-note">
          Internal note{" "}
          <small className="mu">
            (not shown to the customer)
          </small>
        </label>

        <textarea
          id="order-note"
          rows={3}
          maxLength={2000}
          value={note}
          disabled={busy}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Write an internal note..."
        />

        <button
          className="btn"
          disabled={busy || !note.trim()}
          onClick={() =>
            run(
              { action: "add_note", note: note.trim() },
              "Note added."
            )
          }
        >
          Add note
        </button>
      </div>

      {/* CANCEL MODAL */}
      <Modal
        open={modal === "cancel"}
        title="Cancel this order?"
        onClose={closeModal}
        footer={
          <>
            <button
              className="btn"
              disabled={busy}
              onClick={closeModal}
            >
              Keep order
            </button>

            <button
              className="btn danger"
              disabled={busy}
              onClick={() =>
                run(
                  { action: "cancel" },
                  "Order cancelled."
                )
              }
            >
              {busy ? "Please wait..." : "Cancel order"}
            </button>
          </>
        }
      >
        <p>
          The items are returned to stock.

          {o.paymentStatus === "PAID" &&
            " The Success status is demo-only; no money was collected."}
        </p>
      </Modal>

      {/* REFUND MODAL */}
      <Modal
        open={modal === "refund"}
        title="Mark this order as refunded?"
        onClose={closeModal}
        footer={
          <>
            <button
              className="btn"
              disabled={busy}
              onClick={closeModal}
            >
              Cancel
            </button>

            <button
              className="btn danger"
              disabled={busy}
              onClick={() =>
                run(
                  { action: "refund", restock },
                  "Order marked as refunded."
                )
              }
            >
              {busy ? "Please wait..." : "Mark as refunded"}
            </button>
          </>
        }
      >
        <p>
          This only records a demo refund. No money is transferred.
        </p>

        <label className="check">
          <input
            type="checkbox"
            checked={restock}
            disabled={busy}
            onChange={(e) => setRestock(e.target.checked)}
          />

          Return the items to stock
        </label>
      </Modal>
    </div>
  );
}
