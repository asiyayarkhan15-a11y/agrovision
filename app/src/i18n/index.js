// Every piece of text on screen comes from en.json through t("section.key").
import { createContext, useCallback, useContext, useMemo } from "react";
import en from "./en.json";

const LanguageContext = createContext(null);

function lookup(dict, key) {
  return key.split(".").reduce((node, part) => (node == null ? undefined : node[part]), dict);
}

export function LanguageProvider({ children }) {
  const t = useCallback((key, params) => {
    const text = lookup(en, key) ?? key;
    if (!params) return text;
    return text.replace(/\{\{(\w+)\}\}/g, (_, name) => String(params[name] ?? ""));
  }, []);

  const value = useMemo(() => ({ t }), [t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
