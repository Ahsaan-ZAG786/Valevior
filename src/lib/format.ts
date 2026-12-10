
// Currency is GBP for now; it becomes a Store Setting in a later stage.

const gbpFmt = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
});

export const gbp = (pence: number) =>
  gbpFmt.format(pence / 100);

export const num = (n: number) =>
  new Intl.NumberFormat("en-GB").format(n);

// All admin-facing dates and times display in Pakistan Standard Time.
const PAKISTAN_TIMEZONE = "Asia/Karachi";

export const dateTime = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: PAKISTAN_TIMEZONE,
  }).format(d);

export const dateOnly = (d: Date) =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeZone: PAKISTAN_TIMEZONE,
  }).format(d);
