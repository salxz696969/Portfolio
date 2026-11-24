import type { Metadata } from "next";
import Link from "next/link";
import { mono, sans } from "./fonts";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "404 · Sao Visal",
  description: "This page does not exist.",
};

// The site has one root layout per language, so the 404 page brings its own shell.
export default function GlobalNotFound() {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <main
          className="container"
          style={{ minHeight: "100vh", display: "grid", placeContent: "center", gap: 18 }}
        >
          <p className="mono accent">{"// 404"}</p>
          <h1 style={{ fontSize: "clamp(2rem, 5vw, 3.4rem)", lineHeight: 1.1 }}>
            My robot couldn&apos;t find that page.
          </h1>
          <p className="muted">
            <Link className="btn btn-primary" href="/">
              Back to the tour
            </Link>
          </p>
        </main>
      </body>
    </html>
  );
}
