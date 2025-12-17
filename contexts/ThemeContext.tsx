'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './UnifiedAuthContext';

export type ThemeOption = 
  | 'black-cat'
  | 'clear-blue-water'
  | 'cyberpunk-apartment'
  | 'cyberpunk-city'
  | 'stacked-tvs'
  | 'none';

export type ModeOption = 'light' | 'dark';

interface ThemeContextType {
  theme: ThemeOption;
  mode: ModeOption;
  setTheme: (theme: ThemeOption) => Promise<void>;
  setMode: (mode: ModeOption) => Promise<void>;
  getThemeVideoPath: (theme: ThemeOption) => string | null;
  loading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const THEME_STORAGE_KEY = 'spensit-theme';
const MODE_STORAGE_KEY = 'spensit-mode';
const DEFAULT_THEME: ThemeOption = 'none';
const DEFAULT_MODE: ModeOption = 'light';

const THEME_VIDEO_MAP: Record<ThemeOption, string | null> = {
  'black-cat': '/themes/MOBILE-Black-Cat-Stuck-in-Wall.mp4',
  'clear-blue-water': '/themes/MOBILE-Clear-Blue-Water-Beach.mp4',
  'cyberpunk-apartment': '/themes/MOBILE-Cyberpunk-Apartment.mp4',
  'cyberpunk-city': '/themes/MOBILE-Cyberpunk-City-Samurai.mp4',
  'stacked-tvs': '/themes/MOBILE-Stacked-TVs.mp4',
  'none': null,
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const [theme, setThemeState] = useState<ThemeOption>(DEFAULT_THEME);
  const [mode, setModeState] = useState<ModeOption>(DEFAULT_MODE);
  const [mounted, setMounted] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load appearance from database or localStorage
  const loadAppearance = useCallback(async () => {
    if (typeof window === 'undefined') {
      setMounted(true);
      setLoading(false);
      return;
    }

    try {
      // If user is authenticated, try to load from database
      if (user?.id && profile?.brand_id) {
        const { data, error } = await supabase
          .from('appearance')
          .select('theme, mode')
          .eq('user_id', user.id)
          .eq('brand_id', profile.brand_id)
          .single();

        if (!error && data) {
          // Validate theme and mode values
          const loadedTheme = Object.keys(THEME_VIDEO_MAP).includes(data.theme) 
            ? (data.theme as ThemeOption) 
            : DEFAULT_THEME;
          const loadedMode = (data.mode === 'light' || data.mode === 'dark') 
            ? (data.mode as ModeOption) 
            : DEFAULT_MODE;
          
          setThemeState(loadedTheme);
          setModeState(loadedMode);
          
          // Also update localStorage as fallback
          localStorage.setItem(THEME_STORAGE_KEY, loadedTheme);
          localStorage.setItem(MODE_STORAGE_KEY, loadedMode);
          
          setMounted(true);
          setLoading(false);
          return;
        }
      }

      // Fallback to localStorage if not authenticated or database load failed
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) as ThemeOption;
      const savedMode = localStorage.getItem(MODE_STORAGE_KEY) as ModeOption;
      
      if (savedTheme && Object.keys(THEME_VIDEO_MAP).includes(savedTheme)) {
        setThemeState(savedTheme);
      }
      
      if (savedMode === 'light' || savedMode === 'dark') {
        setModeState(savedMode);
      }
      
      setMounted(true);
      setLoading(false);
    } catch (error) {
      console.error('Error loading appearance:', error);
      // Fallback to localStorage on error
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) as ThemeOption;
      const savedMode = localStorage.getItem(MODE_STORAGE_KEY) as ModeOption;
      
      if (savedTheme && Object.keys(THEME_VIDEO_MAP).includes(savedTheme)) {
        setThemeState(savedTheme);
      }
      
      if (savedMode === 'light' || savedMode === 'dark') {
        setModeState(savedMode);
      }
      
      setMounted(true);
      setLoading(false);
    }
  }, [user?.id, profile?.brand_id]);

  // Load appearance on mount and when user/profile changes
  useEffect(() => {
    loadAppearance();
  }, [loadAppearance]);

  // Apply mode to document root so Tailwind dark classes work
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (mode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [mode]);

  // Save theme to database and localStorage
  const setTheme = useCallback(async (newTheme: ThemeOption) => {
    setThemeState(newTheme);
    
    // Update localStorage immediately
    if (typeof window !== 'undefined') {
      localStorage.setItem(THEME_STORAGE_KEY, newTheme);
    }

    // Save to database if authenticated
    if (user?.id && profile?.brand_id) {
      try {
        const { error } = await supabase
          .from('appearance')
          .upsert({
            user_id: user.id,
            brand_id: profile.brand_id,
            theme: newTheme,
            mode: mode, // Keep existing mode
            updated_at: new Date().toISOString(),
          }, {
            onConflict: 'user_id,brand_id'
          });

        if (error) {
          console.error('Error saving theme to database:', error);
        }
      } catch (error) {
        console.error('Error saving theme to database:', error);
      }
    }
  }, [user?.id, profile?.brand_id, mode]);

  // Save mode to database and localStorage
  const setMode = useCallback(async (newMode: ModeOption) => {
    setModeState(newMode);
    
    // Update localStorage immediately
    if (typeof window !== 'undefined') {
      localStorage.setItem(MODE_STORAGE_KEY, newMode);
    }

    // Save to database if authenticated
    if (user?.id && profile?.brand_id) {
      try {
        const { error } = await supabase
          .from('appearance')
          .upsert({
            user_id: user.id,
            brand_id: profile.brand_id,
            theme: theme, // Keep existing theme
            mode: newMode,
            updated_at: new Date().toISOString(),
          }, {
            onConflict: 'user_id,brand_id'
          });

        if (error) {
          console.error('Error saving mode to database:', error);
        }
      } catch (error) {
        console.error('Error saving mode to database:', error);
      }
    }
  }, [user?.id, profile?.brand_id, theme]);

  const getThemeVideoPath = (themeOption: ThemeOption): string | null => {
    return THEME_VIDEO_MAP[themeOption] || null;
  };

  // Always provide context, but use default values until mounted to prevent hydration mismatch
  const contextValue = mounted 
    ? { theme, mode, setTheme, setMode, getThemeVideoPath, loading }
    : { 
        theme: DEFAULT_THEME, 
        mode: DEFAULT_MODE, 
        setTheme: async () => {}, 
        setMode: async () => {}, 
        getThemeVideoPath, 
        loading: true 
      };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
}

// Theme metadata for display
export const THEME_OPTIONS: Array<{ value: ThemeOption; label: string; description: string }> = [
  { value: 'none', label: 'None', description: 'No background video' },
  { value: 'black-cat', label: 'Black Cat', description: 'Black cat stuck in wall' },
  { value: 'clear-blue-water', label: 'Clear Blue Water', description: 'Beautiful beach scene' },
  { value: 'cyberpunk-apartment', label: 'Cyberpunk Apartment', description: 'Futuristic apartment view' },
  { value: 'cyberpunk-city', label: 'Cyberpunk City', description: 'Samurai cityscape' },
  { value: 'stacked-tvs', label: 'Stacked TVs', description: 'Modern tech aesthetic' },
];

