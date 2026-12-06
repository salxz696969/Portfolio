import type { ReactNode } from "react";
import { khmer, mono, sans } from "@/app/fonts";
import { profile } from "@/content/profile";
import { defaultLocale, LOCALE_STORAGE_KEY, localeTag } from "@/i18n";
import "@/styles/globals.css";

/**
 * The 3D models, downloaded while the page's scripts load instead of after
 * (the tour only asks for them once three.js has arrived). The link matches
 * three's GLTFLoader request (CORS, same-origin credentials) so it is reused.
 */
const MODELS = [profile.robotModelPath, profile.carModelPath];

// Runs before first paint:
// - turns the tour layout on when WebGL is likely to work, so the pinned
//   sections don't jump once the scene loads (the scene sets data-tour="off"
//   itself if it fails to start), starts downloading the models, and locks the
//   page at its first screen until the robot is in (data-tour-loading, cleared
//   by components/tour; the timeout is a safety net only if the app never
//   hydrates: once it has, components/tour marks the lock "app" and owns it);
// - when the visitor prefers Khmer (same rule as preferredLocale()), hides the
//   text until React has switched it, so English doesn't flash. LocaleProvider
//   un-hides it; the timeout is only a safety net if the app never hydrates.
const bootScript = `(function(){var d=document.documentElement;try{var c=document.createElement("canvas");if(c.getContext("webgl2")||c.getContext("webgl")){d.dataset.tour="on";d.dataset.tourLoading="";setTimeout(function(){if(d.dataset.tourLoading==="")delete d.dataset.tourLoading},30000);${JSON.stringify(MODELS)}.forEach(function(u){var k=document.createElement("link");k.rel="preload";k.as="fetch";k.crossOrigin="anonymous";k.href=u;document.head.appendChild(k)})}}catch(e){}try{var l=localStorage.getItem(${JSON.stringify(LOCALE_STORAGE_KEY)});if(l!=="en"&&l!=="km")l=/^km\\b/i.test(navigator.language||"")?"km":"en";if(l==="km"){d.dataset.localePending="km";setTimeout(function(){delete d.dataset.localePending},6000)}}catch(e){}})();`;

/** The <html> shell. */
export function Document({ children }: { children: ReactNode }) {
  return (
    <html
      lang={localeTag[defaultLocale]}
      data-locale={defaultLocale}
      className={`${sans.variable} ${mono.variable} ${khmer.variable}`}
      suppressHydrationWarning
    >
      <body>
        {/* Must run synchronously before the sections paint, so not next/script
            (which defers inline scripts until Next's runtime loads). */}
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        {children}
      </body>
    </html>
  );
}
