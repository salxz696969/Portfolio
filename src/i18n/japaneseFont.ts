import { Noto_Sans_JP } from "next/font/google";

/**
 * Noto Sans JP, for Japanese text. Import this file only with `import()`:
 * Google splits the font into about 120 unicode-range files, and the rules
 * naming them (one variable font, so one set for all weights) are a large
 * stylesheet that would hold up the first paint in every language.
 */
export const japanese = Noto_Sans_JP({
  subsets: ["latin"],
  variable: "--font-ja",
  display: "swap",
  preload: false,
});
