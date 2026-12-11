import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { LanguageCode } from "../types/votechain";
import { TRANSLATIONS, type TranslationDictionary } from "../i18n/translations";

interface I18nContextValue {
  language: LanguageCode;
  isRtl: boolean;
  t: TranslationDictionary;
  setLanguage: (lang: LanguageCode) => void;
  formatRole: (role: string) => string;
  formatLocaleDate: (unixSeconds: number) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

const UI_LANGUAGE_CACHE_KEY = "votechain.ui.language";

function readInitialLanguage(): LanguageCode {
  try {
    const raw = window.localStorage.getItem(UI_LANGUAGE_CACHE_KEY);
    if (raw === "fr" || raw === "ar" || raw === "en") return raw;
  } catch {
    // ignore storage access issues
  }
  return "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(readInitialLanguage);
  const isRtl = language === "ar";

  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = isRtl ? "rtl" : "ltr";
    try {
      window.localStorage.setItem(UI_LANGUAGE_CACHE_KEY, language);
    } catch {
      // ignore
    }
  }, [language, isRtl]);

  const setLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
  }, []);

  const t = TRANSLATIONS[language];

  const formatRole = useCallback(
    (role: string) => {
      const map = t.roles as Record<string, string>;
      return map[role] ?? role;
    },
    [t]
  );

  const formatLocaleDate = useCallback(
    (unixSeconds: number) => {
      if (!unixSeconds) return "—";
      const locale = language === "ar" ? "ar" : language === "fr" ? "fr-FR" : "en-US";
      return new Date(unixSeconds * 1000).toLocaleString(locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    },
    [language]
  );

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      isRtl,
      t,
      setLanguage,
      formatRole,
      formatLocaleDate,
    }),
    [language, isRtl, t, setLanguage, formatRole, formatLocaleDate]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
