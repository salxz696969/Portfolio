import type { ReactNode } from "react";
import { Document } from "@/components/site/Document";
import { buildMetadata } from "@/lib/metadata";

export { viewport } from "@/lib/metadata";
export const metadata = buildMetadata("km");

export default function KhmerLayout({ children }: { children: ReactNode }) {
  return <Document locale="km">{children}</Document>;
}
