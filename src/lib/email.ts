import "server-only";

/** Optional transactional email. Without Resend credentials the shop remains fully usable and no mail is sent. */
export async function sendStoreEmail(to: string, subject: string, html: string, idempotencyKey?: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from || !to) return { sent: false, reason: "Email is not configured." };
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey.slice(0, 256) } : {}) },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      console.error("[email] provider rejected email:", response.status, detail.slice(0, 500));
      return { sent: false, reason: "Email provider rejected the message." };
    }
    return { sent: true };
  } catch (error) {
    console.error("[email] network error:", error);
    return { sent: false, reason: "Email service is unavailable." };
  }
}

export const escapeEmail = (s: string) => s.replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
