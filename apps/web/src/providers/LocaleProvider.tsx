'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { formatDateByLocale, getDictionary, type Dictionary, type Locale } from '@bnus/i18n';

const STORAGE_KEY = 'bnus-locale';

interface LocaleContextValue {
  locale: Locale;
  t: Dictionary;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  formatDate: (isoDate: string) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === 'vi' || saved === 'en') return saved;
    }
    return 'vi';
  });

  useEffect(() => {
    document.documentElement.lang = locale;
    if (typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(STORAGE_KEY, locale);
    }
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => (prev === 'vi' ? 'en' : 'vi'));
  }, []);

  const formatDate = useCallback((isoDate: string) => formatDateByLocale(isoDate, locale), [locale]);
  const t = getDictionary(locale);

  return (
    <LocaleContext.Provider value={{ locale, t, setLocale, toggleLocale, formatDate }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useI18n(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useI18n must be used within LocaleProvider');
  return ctx;
}
