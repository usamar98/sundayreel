"use client";
import { createContext, useContext, useState, useEffect, useMemo } from "react";
import { Globe2 } from "lucide-react";
import {
  englishPath,
  localeFor,
  localizedPath,
  privatePaths,
  type Locale,
} from "@/lib/locales";
import { translator } from "@/lib/translations";

const context = createContext({
  ...translator("en-US"),
  switchTo: (() => {}) as (next: Locale) => void,
});
export function LocaleProvider({
  initial,
  children,
}: {
  initial: Locale;
  children: React.ReactNode;
}) {
  const [locale, set] = useState(initial);
  const value = useMemo(
    () => ({
      ...translator(locale),
      switchTo(next: Locale) {
        if (next === locale) return;
        document.cookie =
          "reel-region=" +
          next +
          "; Path=/; SameSite=Lax; Max-Age=31536000" +
          (location.protocol === "https:" ? "; Secure" : "");
        const dest =
          localizedPath(location.pathname, next) +
          location.search +
          location.hash;
        // Avoid remounting a draft, invitation, recorder or private gift mid-flow.
        if (privatePaths.includes(englishPath(location.pathname))) {
          set(next);
          document.documentElement.lang = next;
          window.history.replaceState(null, "", dest);
        } else location.assign(dest);
      },
    }),
    [locale],
  );
  useEffect(() => {
    const restore = () => {
      const next = localeFor(
        location.pathname,
        document.documentElement.lang,
        navigator.language,
      );
      set(next);
      document.documentElement.lang = next;
    };
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);
  return <context.Provider value={value}>{children}</context.Provider>;
}
export function useLocale() {
  return useContext(context);
}
export function LanguageSwitch() {
  const { locale, de, switchTo } = useLocale();
  return (
    <label className="languageSwitch">
      <Globe2 aria-hidden size={15} />
      <span aria-hidden>{de ? "DE" : "EN"}</span>
      <select
        aria-label={de ? "Sprache" : "Language"}
        value={locale}
        onChange={(e) => switchTo(e.target.value as Locale)}
      >
        <option value="en-US" lang="en-US">
          English (US)
        </option>
        <option value="en-CA" lang="en-CA">
          English (Canada)
        </option>
        <option value="de-DE" lang="de-DE">
          Deutsch (Deutschland)
        </option>
        <option value="de-AT" lang="de-AT">
          Deutsch (Österreich)
        </option>
      </select>
    </label>
  );
}
