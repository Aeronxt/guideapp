'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from './UnifiedAuthContext';

interface LanguageContextType {
  language: string;
  setLanguage: (language: string) => void;
  isBengali: boolean;
  isEnglish: boolean;
  getLocalizedText: (englishText: string, bengaliText: string) => string;
  getDatabaseLanguage: () => string;
  t: (key: string, options?: any) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const { profile } = useAuth();
  const { i18n, t } = useTranslation();
  const [language, setLanguageState] = useState<string>('english');

  // Update language when profile changes
  useEffect(() => {
    if (profile?.language) {
      setLanguageState(profile.language);
      // Update i18n language
      const i18nLanguage = profile.language === 'bengali' ? 'bn' : 'en';
      i18n.changeLanguage(i18nLanguage);
    }
  }, [profile?.language, i18n]);

  const setLanguage = (newLanguage: string) => {
    setLanguageState(newLanguage);
    // Update i18n language
    const i18nLanguage = newLanguage === 'bengali' ? 'bn' : 'en';
    i18n.changeLanguage(i18nLanguage);
  };

  const isBengali = language === 'bengali';
  const isEnglish = language === 'english';

  const getLocalizedText = (englishText: string, bengaliText: string): string => {
    return isBengali ? bengaliText : englishText;
  };

  const getDatabaseLanguage = (): string => {
    return language;
  };

  const value: LanguageContextType = {
    language,
    setLanguage,
    isBengali,
    isEnglish,
    getLocalizedText,
    getDatabaseLanguage,
    t,
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
}

// Helper hook for database queries with language context
export function useDatabaseLanguage() {
  const { getDatabaseLanguage } = useLanguage();
  return getDatabaseLanguage();
}

// Helper hook for localized text
export function useLocalizedText() {
  const { getLocalizedText } = useLanguage();
  return getLocalizedText;
}
