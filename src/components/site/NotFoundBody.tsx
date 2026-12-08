"use client";

import Link from "next/link";
import { useLocale } from "@/i18n/LocaleProvider";

/** The 404 page's words, in the visitor's language. */
export function NotFoundBody() {
  const { dict } = useLocale();
  return (
    <main className="page-wrap grid min-h-screen place-content-center gap-[18px]">
      <p className="font-code text-accent">{"// 404"}</p>
      <h1 className="text-[clamp(2rem,5vw,3.4rem)] leading-[1.1]">{dict.notFound.title}</h1>
      <p>
        <Link className="btn btn-primary" href="/">
          {dict.notFound.back}
        </Link>
      </p>
    </main>
  );
}