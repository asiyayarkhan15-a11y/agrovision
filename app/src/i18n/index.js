// Every piece of text on screen comes from en.json / ur.json through t("section.key").
import { createContext, useCallback, useContext, useMemo, useState } from "react";
import en from "./en.json";
import ur from "./ur.json";

const dictionaries = { en, ur };

const LanguageContext = createContext(null);

function lookup(dict, key) {
  return key.split(".").reduce((node, part) => (node == null ? undefined : node[part]), dict);
}

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState("en");

  const t = useCallback(
    (key, params) => {
      const text = lookup(dictionaries[language], key) ?? lookup(en, key) ?? key;
      if (!params) return text;
      return text.replace(/\{\{(\w+)\}\}/g, (_, name) => String(params[name] ?? ""));
    },
    [language]
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, t]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
