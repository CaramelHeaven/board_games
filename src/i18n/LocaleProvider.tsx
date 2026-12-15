import { createContext, type ComponentChildren } from "preact";
import { useCallback, useContext, useEffect, useMemo } from "preact/hooks";
import { useExternalStore } from "@/components/useExternalStore";
import {
  DEFAULT_LOCALE,
  isLocale,
  LOCALE_HTML_LANG,
  matchLocale,
  type Locale,
  type Translated,
} from "./types";
import { format, ui, type UiKey } from "./ui";

const STORAGE_KEY = "board-games:locale";

/**
 * The chosen language is external state (localStorage), so it is read
 * through useExternalStore: the server snapshot is always the default
 * language, the client one is whatever was saved. Hydration sees the
 * prerendered default, and the saved language is applied before first paint.
 */
const listeners = new Set<() => void>();
let cached: Locale | null = null;

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/**
 * What the browser asks for. Deliberately not written to localStorage: only an
 * explicit choice is stored, so a saved language always beats a guess and a
 * reader who changes their system language is followed rather than overruled.
 */
function detectLocale(): Locale {
  // Some embedded browsers report an empty list rather than none at all.
  const tags = navigator.languages.length
    ? navigator.languages
    : [navigator.language];
  return matchLocale(tags) ?? DEFAULT_LOCALE;
}

function getSnapshot(): Locale {
  if (cached === null) {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      // Blocked storage throws on access. This runs during render of the
      // provider that wraps the whole page, so an escape here blanks the site.
    }
    cached = isLocale(stored) ? stored : detectLocale();
  }
  return cached;
}

function getServerSnapshot(): Locale {
  return DEFAULT_LOCALE;
}

function storeLocale(next: Locale): void {
  cached = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Not saved — the choice still applies until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  /** The value of a multilingual content string in the current language. */
  t: (value: Translated) => string;
  /** An interface-chrome string by key, with {placeholder} substitution. */
  ut: (key: UiKey, values?: Record<string, string | number>) => string;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ComponentChildren }) {
  const locale = useExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    document.documentElement.lang = LOCALE_HTML_LANG[locale];

    document.title = ui.siteTitle[locale];
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    storeLocale(next);
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      t: (translated) => translated[locale],
      ut: (key, values) =>
        values ? format(ui[key][locale], values) : ui[key][locale],
    }),
    [locale, setLocale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale called outside LocaleProvider");
  }
  return context;
}

/** Test hook: forget the resolved language, as a page reload would. */
export function resetLocaleForTests(): void {
  cached = null;
  listeners.clear();
}
