import type { ReactNode } from "react";
import { khmer, mono, sans } from "@/app/fonts";
import { localeTag, type Locale } from "@/i18n";
import "@/styles/globals.css";

// Runs before first paint: turns the tour layout on when WebGL is likely to work,
// so the pinned sections don't jump once the scene loads. The scene sets
// data-tour="off" itself if it fails to start.
const tourFlag = `(function(){try{var c=document.createElement("canvas");if(c.getContext("webgl2")||c.getContext("webgl"))document.documentElement.dataset.tour="on"}catch(e){}})();`;

/** The <html> shell shared by every locale's root layout. */
export function Document({ locale, children }: { locale: Locale; children: ReactNode }) {
  return (
    <html
      lang={localeTag[locale]}
      data-locale={locale}
      className={`${sans.variable} ${mono.variable} ${khmer.variable}`}
      suppressHydrationWarning
    >
      <body>
        {/* Must run synchronously before the sections paint, so not next/script
            (which defers inline scripts until Next's runtime loads). */}
        <script dangerouslySetInnerHTML={{ __html: tourFlag }} />
        {children}
      </body>
    </html>
  );
}
