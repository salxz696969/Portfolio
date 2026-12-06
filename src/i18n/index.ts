import type { Locale } from "./config";
import { en } from "./dictionaries/en";
import { ja } from "./dictionaries/ja";
import { km } from "./dictionaries/km";
import type { Dictionary } from "./types";

const dictionaries: Record<Locale, Dictionary> = { en, km, ja };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export * from "./config";
export type { AboutTile, Dictionary, ExperienceCopy } from "./types";
