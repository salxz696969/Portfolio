import { Be_Vietnam_Pro, DM_Mono, Noto_Sans_JP } from "next/font/google";
import localFont from "next/font/local";

export const sans = Be_Vietnam_Pro({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const mono = DM_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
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

// Japanese text falls through to Noto Sans JP. Google splits it into many
// small unicode-range files, so a page only downloads the characters it shows.
export const japanese = Noto_Sans_JP({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-ja",
  display: "swap",
  preload: false,
});
