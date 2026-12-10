import { notFound } from "next/navigation";
import AdminModule from "@/components/admin/AdminModule";

const SECTIONS: Record<string, string> = {
  collections: "Collections", customers: "Customers", discounts: "Discounts", pages: "Pages & CMS",
  blog: "Blog CMS", theme: "Theme Editor", media: "Media Library", analytics: "Analytics", delivery: "Delivery Zones",
};
export async function generateMetadata(props: { params: Promise<{ section: string }> }) {
  const { section } = await props.params;
  return { title: `${SECTIONS[section] ?? "Admin"} | VALEVOIR Admin` };
}
export default async function Section(props: { params: Promise<{ section: string }> }) {
  const { section } = await props.params;
  if (!SECTIONS[section]) notFound();
  return <AdminModule section={section} />;
}
