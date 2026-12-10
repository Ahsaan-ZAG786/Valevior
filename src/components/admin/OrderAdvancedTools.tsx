
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "./api";
import { gbp } from "@/lib/format";

type Item = {
  id: string;
  title: string;
  quantity: number;
  pricePence: number;
};

type Props = {
  id: string;
  items: Item[];
  totalPence: number;
  refundPence: number;
  paymentStatus: string;
  editable: boolean;
  canRefund: boolean;
};

export default function OrderAdvancedTools({
  id,
  items,
  totalPence,
  refundPence,
  paymentStatus,
  editable,
  canRefund,
}: Props) {
  const router = useRouter();

  const remainingPence = Math.max(
    0,
    totalPence - refundPence
  );

  const [qty, setQty] = useState<Record<string, number>>(
    () =>
      Object.fromEntries(
        items.map((item) => [item.id, item.quantity])
      )
  );

  const [amount, setAmount] = useState(
    (remainingPence / 100).toFixed(2)
  );

  const [note, setNote] = useState("");
  const [restock, setRestock] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    setQty(
      Object.fromEntries(
        items.map((item) => [item.id, item.quantity])
      )
    );

    setAmount(
      (Math.max(0, totalPence - refundPence) / 100).toFixed(2)
    );

    setRestock(false);
  }, [items, totalPence, refundPence]);

  const refundAmountPence = Math.round(
    Number(amount) * 100
  );

  const isFinalRefund =
    refundAmountPence > 0 &&
    refundAmountPence === remainingPence;

  const hasQuantityChanges = items.some(
    (item) => (qty[item.id] ?? item.quantity) !== item.quantity
  );

  function showMessage(message: string, isError = false) {
    setMsg(message);
    setError(isError);
  }

  async function saveItems() {
    if (busy || !hasQuantityChanges) return;

    setBusy(true);
    showMessage("");

    try {
      await api(
        `/api/admin/orders/${id}/items`,
        "POST",
        {
          items: items.map((item) => ({
            itemId: item.id,
            quantity: qty[item.id] ?? item.quantity,
          })),
        }
      );

      showMessage("Order items updated successfully.");
      router.refresh();
    } catch (e) {
      showMessage(
        (e as Error).message || "Unable to update order items.",
        true
      );
    } finally {
      setBusy(false);
    }
  }

  async function recordRefund() {
    if (busy) return;

    if (
      !Number.isFinite(refundAmountPence) ||
      refundAmountPence <= 0
    ) {
      showMessage("Enter a valid refund amount.", true);
      return;
    }

    if (refundAmountPence > remainingPence) {
      showMessage(
        `Maximum refundable amount is ${gbp(remainingPence)}.`,
        true
      );
      return;
    }

    if (restock && !isFinalRefund) {
      showMessage(
        "Stock can only be restored with the final refund.",
        true
      );
      return;
    }

    setBusy(true);
    showMessage("");

    try {
      await api(
        `/api/admin/orders/${id}/refunds`,
        "POST",
        {
          amountPence: refundAmountPence,
          note: note.trim(),
          restock,
        }
      );

      showMessage(
        "Demo refund recorded successfully. No money was transferred."
      );

      setNote("");
      setRestock(false);
      router.refresh();
    } catch (e) {
      showMessage(
        (e as Error).message || "Unable to record refund.",
        true
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {editable && (
        <section className="card stack">
          <h2>Edit order quantities</h2>

          <p className="mu">
            Available for unpaid and unfulfilled orders.
            Stock availability is checked by the server.
          </p>

          {items.map((item) => (
            <div
              className="row between gap"
              key={item.id}
            >
              <span>
                {item.title}
                <small className="mu">
                  {" "}· {gbp(item.pricePence)} each
                </small>
              </span>

              <input
                aria-label={`Quantity for ${item.title}`}
                type="number"
                min="0"
                max="20"
                step="1"
                value={qty[item.id] ?? item.quantity}
                disabled={busy}
                onChange={(e) => {
                  const value = Math.trunc(
                    Number(e.target.value) || 0
                  );

                  setQty((current) => ({
                    ...current,
                    [item.id]: Math.max(
                      0,
                      Math.min(20, value)
                    ),
                  }));
                }}
                style={{ width: 85 }}
              />
            </div>
          ))}

          <button
            className="btn"
            disabled={busy || !hasQuantityChanges}
            onClick={() => void saveItems()}
          >
            {busy ? "Saving..." : "Save order items"}
          </button>
        </section>
      )}

      {canRefund &&
        ["PAID", "PARTIALLY_REFUNDED"].includes(paymentStatus) && (
          <section className="card stack">
            <h2>Partial refund record</h2>

            <p className="mu">
              Remaining refundable amount:{" "}
              <strong>{gbp(remainingPence)}</strong>
            </p>

            <label className="stack">
              <span className="lbl">Refund amount (£)</span>

              <input
                type="number"
                min="0.01"
                max={remainingPence / 100}
                step="0.01"
                value={amount}
                disabled={busy || remainingPence <= 0}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>

            <label className="stack">
              <span className="lbl">
                Internal note (optional)
              </span>

              <textarea
                rows={2}
                maxLength={500}
                value={note}
                disabled={busy}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Reason for this refund..."
              />
            </label>

            {isFinalRefund && (
              <label className="row gap">
                <input
                  type="checkbox"
                  checked={restock}
                  disabled={busy}
                  onChange={(e) => setRestock(e.target.checked)}
                />

                <span>
                  Return order items to inventory
                </span>
              </label>
            )}

            <p className="mu">
              This records a manual demo refund only.
              No payment gateway or money transfer is used.
            </p>

            <button
              className="btn danger"
              disabled={
                busy ||
                remainingPence <= 0 ||
                refundAmountPence <= 0 ||
                refundAmountPence > remainingPence
              }
              onClick={() => void recordRefund()}
            >
              {busy ? "Recording..." : "Record refund"}
            </button>
          </section>
        )}

      {msg && (
        <p
          className={error ? "alert" : "mu"}
          role="status"
          aria-live="polite"
        >
          {msg}
        </p>
      )}
    </>
  );
}
