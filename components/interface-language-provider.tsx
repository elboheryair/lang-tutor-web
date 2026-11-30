"use client";

import {
  normalizeUiLanguage,
  uiLanguageDirection,
  type UiLanguageCode,
} from "@/lib/ui-language";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type InterfaceLanguageContextValue = {
  language: UiLanguageCode;
  direction: "ltr" | "rtl";
};

const InterfaceLanguageContext =
  createContext<InterfaceLanguageContextValue | null>(null);

type InterfaceLanguageProviderProps = {
  children: ReactNode;
  initialLanguage: UiLanguageCode;
};

export function InterfaceLanguageProvider({
  children,
  initialLanguage,
}: InterfaceLanguageProviderProps) {
  const [language, setLanguage] = useState(initialLanguage);

  useEffect(() => {
    setLanguage(normalizeUiLanguage(initialLanguage));
  }, [initialLanguage]);

  const value = useMemo(
    () => ({
      language,
      direction: uiLanguageDirection(language),
    }),
    [language],
  );

  return (
    <InterfaceLanguageContext.Provider value={value}>
      <div lang={language} dir={value.direction} className="contents">
        {children}
      </div>
    </InterfaceLanguageContext.Provider>
  );
}

export function useInterfaceLanguage(): InterfaceLanguageContextValue {
  const context = useContext(InterfaceLanguageContext);
  if (!context) {
    return { language: "en", direction: "ltr" };
  }
  return context;
}