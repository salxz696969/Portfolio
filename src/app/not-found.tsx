import type { Metadata } from "next";
import { NotFoundBody } from "@/components/site/NotFoundBody";
import { LocaleProvider } from "@/i18n/LocaleProvider";

export const metadata: Metadata = {
  title: "404 · Sao Visal",
  description: "This page does not exist.",
};

export default function NotFound() {
  return (
    <LocaleProvider keepTitle>
      <NotFoundBody />
    </LocaleProvider>
  );
}