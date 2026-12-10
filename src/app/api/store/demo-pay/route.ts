import { NextResponse } from "next/server";
/** Legacy automatic demo-payment endpoint is disabled. Success is admin-only and manual. */
export async function POST() {
  return NextResponse.json({ error: "Automatic demo payment is disabled. An administrator must manually update the status." }, { status: 410 });
}
