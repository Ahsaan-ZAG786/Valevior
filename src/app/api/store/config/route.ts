import { NextResponse } from "next/server";
import { getSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";
// Public: only what the storefront needs to show store, delivery and tax configuration.
export async function GET() {
  try {
    const [store, delivery, tax] = await Promise.all([getSetting("store"), getSetting("delivery"), getSetting("tax")]);
    return NextResponse.json({ storeName: store.name, delivery, tax }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) { console.error("[store] config failed:", e); return NextResponse.json({ error: "Unavailable." }, { status: 503 }); }
}
