import type { ReactNode } from "react";
import { Document } from "@/components/site/Document";
import { buildMetadata, viewport as siteViewport } from "@/lib/metadata";

export const metadata = buildMetadata();
export const viewport = siteViewport;

export default function RootLayout({ children }: { children: ReactNode }) {
  return <Document>{children}</Document>;
}
