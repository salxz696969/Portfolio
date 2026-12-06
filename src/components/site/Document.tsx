import type { ReactNode } from "react";
import { japanese, khmer, mono, sans } from "@/app/fonts";
import { profile } from "@/content/profile";
import { defaultLocale, LOCALE_STORAGE_KEY, localeTag } from "@/i18n";
import {
  ACCENT_STORAGE_KEY,
  ACCENTS,
  BUBBLE_STORAGE_KEY,
  BUBBLES,
  DEFAULT_BUBBLE,
  ICON_STORAGE_KEY,
  ICON_STYLES,
  LAYOUT_CHOICES,
  LIGHT_STYLE_STORAGE_KEY,
  LIGHT_STYLES,
  THEME_STORAGE_KEY,
} from "@/lib/theme";
import "@/styles/globals.css";

/**
 * The 3D models, downloaded while the page's scripts load instead of after
 * (the tour only asks for them once three.js has arrived). The link matches
 * three's GLTFLoader request (CORS, same-origin credentials) so it is reused.
 */
const MODELS = [profile.robotModelPath, profile.carModelPath, profile.townModelPath];

// Runs before first paint:
// - turns the tour layout on when WebGL is likely to work, so the pinned
//   sections don't jump once the scene loads (the scene sets data-tour="off"
//   itself if it fails to start), and starts downloading the models;
// - locks the page at its first screen (data-tour-loading). components/tour
//   lifts the lock once the 3D tour is ready, and only then: without the robot
//   (no WebGL, or the scene fails) the page doesn't scroll at all;
// - when the visitor prefers Khmer or Japanese (same rule as preferredLocale()), hides the
//   text until React has switched it, so English doesn't flash. LocaleProvider
//   un-hides it; the timeout is only a safety net if the app never hydrates;
// - sets the light or dark theme (same rule as preferredTheme() in lib/theme.ts:
//   the saved choice, else the device's setting), so the page paints in it,
//   with the saved light style and accent colour (data-light, data-accent).
const bootScript = `(function(){var d=document.documentElement;d.dataset.tourLoading="";try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";d.dataset.theme=t;var s=localStorage.getItem(${JSON.stringify(LIGHT_STYLE_STORAGE_KEY)});if(${JSON.stringify(LIGHT_STYLES)}.indexOf(s)>=0)d.dataset.light=s;var a=localStorage.getItem(${JSON.stringify(ACCENT_STORAGE_KEY)});if(${JSON.stringify(ACCENTS)}.indexOf(a)>=0)d.dataset.accent=a;var b=localStorage.getItem(${JSON.stringify(BUBBLE_STORAGE_KEY)});d.dataset.bubble=${JSON.stringify(BUBBLES)}.indexOf(b)>=0?b:${JSON.stringify(DEFAULT_BUBBLE)};var i=localStorage.getItem(${JSON.stringify(ICON_STORAGE_KEY)});if(${JSON.stringify(ICON_STYLES)}.indexOf(i)>=0)d.dataset.icons=i;${JSON.stringify(Object.values(LAYOUT_CHOICES))}.forEach(function(o){var v=localStorage.getItem(o.key);if(o.options.indexOf(v)>=0)d.dataset[o.attr]=v})}catch(e){d.dataset.theme="dark"}try{var c=document.createElement("canvas");if(c.getContext("webgl2")||c.getContext("webgl")){d.dataset.tour="on";${JSON.stringify(MODELS)}.forEach(function(u){var k=document.createElement("link");k.rel="preload";k.as="fetch";k.crossOrigin="anonymous";k.href=u;document.head.appendChild(k)})}}catch(e){}try{var l=localStorage.getItem(${JSON.stringify(LOCALE_STORAGE_KEY)});var n=navigator.language||"";if(l!=="en"&&l!=="km"&&l!=="ja")l=/^km\\b/i.test(n)?"km":/^ja\\b/i.test(n)?"ja":"en";if(l!=="en"){d.dataset.localePending=l;setTimeout(function(){delete d.dataset.localePending},6000)}}catch(e){}})();`;

/** The <html> shell. */
export function Document({ children }: { children: ReactNode }) {
  return (
    <html
      lang={localeTag[defaultLocale]}
      data-locale={defaultLocale}
      className={`${sans.variable} ${mono.variable} ${khmer.variable} ${japanese.variable}`}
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
