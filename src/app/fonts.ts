import localFont from "next/font/local";

export const quicksand = localFont({
  src: "./fonts/Quicksand.woff2",
  weight: "300 700",
  variable: "--font-quicksand",
  display: "swap",
});

export const sans = localFont({
  src: [
    { path: "./fonts/BeVietnamPro-Light.woff2", weight: "300" },
    { path: "./fonts/BeVietnamPro-Regular.woff2", weight: "400" },
    { path: "./fonts/BeVietnamPro-Medium.woff2", weight: "500" },
    { path: "./fonts/BeVietnamPro-SemiBold.woff2", weight: "600" },
    { path: "./fonts/BeVietnamPro-Bold.woff2", weight: "700" },
  ],
  variable: "--font-sans",
  display: "swap",
  preload: false,
});

export const mono = localFont({
  src: [
    { path: "./fonts/DMMono-Regular.woff2", weight: "400" },
    { path: "./fonts/DMMono-Medium.woff2", weight: "500" },
  ],
  variable: "--font-mono",
  display: "swap",
  adjustFontFallback: false,
});

// The Kantumruy Pro 1.002 master used by NexTask, encoded as WOFF2.
export const khmer = localFont({
  src: "./fonts/KantumruyPro.woff2",
  weight: "100 700",
  variable: "--font-khmer",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

// Japanese text falls through to Noto Sans JP, loaded with the language (i18n/japaneseFont.ts).
