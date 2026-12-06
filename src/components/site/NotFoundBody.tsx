"use client";

import Link from "next/link";
import { useLocale } from "@/i18n/LocaleProvider";

/** The 404 page's words, in the visitor's language. */
export function NotFoundBody() {
  const { dict } = useLocale();
  return (
    <main className="container" style={{ minHeight: "100vh", display: "grid", placeContent: "center", gap: 18 }}>
      <p className="mono accent">{"// 404"}</p>
      <h1 style={{ fontSize: "clamp(2rem, 5vw, 3.4rem)", lineHeight: 1.1 }}>{dict.notFound.title}</h1>
      <p>
        <Link className="btn btn-primary" href="/">
          {dict.notFound.back}
        </Link>
      </p>
    </main>
  );
}