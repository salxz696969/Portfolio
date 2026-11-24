import { Be_Vietnam_Pro, DM_Mono, Kantumruy_Pro } from "next/font/google";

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

// Be Vietnam Pro has no Khmer glyphs; Khmer text falls through to Kantumruy Pro.
export const khmer = Kantumruy_Pro({
  subsets: ["khmer"],
  variable: "--font-khmer",
  display: "swap",
  preload: false,
});
