"use client";

import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  defaultLocale,
  LOCALE_STORAGE_KEY,
  localeTag,
  preferredLocale,
  type Locale,
} from "./config";
import { getDictionary } from "./index";
import type { Dictionary } from "./types";

interface LocaleContextValue {
  locale: Locale;
  dict: Dictionary;
  setLocale: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

/**
 * Holds the current language. The static HTML is English; a saved or
 * browser-preferred Khmer choice is applied right after hydration (the page is
 * hidden until then, so there is no flash of the wrong language).
 */
/** `keepTitle` leaves the document's title alone (the 404 page has its own). */
export function LocaleProvider({ children, keepTitle = false }: { children: ReactNode; keepTitle?: boolean }) {
  const [locale, setLocaleState] = useState<Locale>(defaultLocale);
  // False until the visitor's preference has been applied (the first render must match the static HTML).
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- intentional post-hydration sync
    setLocaleState(preferredLocale());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const html = document.documentElement;
    html.lang = localeTag[locale];
    html.dataset.locale = locale;
    delete html.dataset.localePending;
    if (!keepTitle) document.title = getDictionary(locale).meta.title;
  }, [locale, ready, keepTitle]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Private mode or storage disabled: the choice just won't be remembered.
    }
  }, []);

  const value = useMemo(
    () => ({ locale, dict: getDictionary(locale), setLocale }),
    [locale, setLocale],
  );
  return <LocaleContext value={value}>{children}</LocaleContext>;
}

export function useLocale(): LocaleContextValue {
  const value = use(LocaleContext);
  if (!value) throw new Error("useLocale must be used inside <LocaleProvider>");
  return value;
}
