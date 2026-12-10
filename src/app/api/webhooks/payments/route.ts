import { NextResponse } from "next/server";
/** Payment provider callbacks are intentionally disabled for VALEVOIR's manual demo-status workflow. */
export async function POST() {
  return NextResponse.json({ error: "Payment gateway integration is disabled for this store." }, { status: 410 });
}
