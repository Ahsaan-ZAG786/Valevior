import "./globals.css";
import type { Metadata } from "next";
const site = process.env.APP_BASE_URL || "http://localhost:3000";
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "VALEVOIR | Smarter Home. Better Living.", template: "%s | VALEVOIR" },
  description: "Heated airers, drying pods, dehumidifiers and moisture control for UK homes.",
  applicationName: "VALEVOIR",
  openGraph: { type: "website", siteName: "VALEVOIR", title: "VALEVOIR | Smarter Home. Better Living." },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en-GB"><body>{children}</body></html>;
}
