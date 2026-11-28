import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

export type ThemeMode = 'dark' | 'light';
export type GlassQualityMode = 'high' | 'low';

interface ThemeContextValue {
  theme: ThemeMode;
  glassQuality: GlassQualityMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setGlassQuality: (quality: GlassQualityMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const THEME_STORAGE_KEY = 'sinapse:theme';
const QUALITY_STORAGE_KEY = 'sinapse:glass-quality';

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') {
      return 'dark';
    }
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'light' ? 'light' : 'dark';
  });

  const [glassQuality, setGlassQualityState] = useState<GlassQualityMode>(() => {
    if (typeof window === 'undefined' || typeof window.localStorage?.getItem !== 'function') {
      return 'high';
    }
    const saved = window.localStorage.getItem(QUALITY_STORAGE_KEY);
    return saved === 'low' ? 'low' : 'high';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-glass-quality', glassQuality);
    if (typeof window.localStorage?.setItem === 'function') {
      window.localStorage.setItem(QUALITY_STORAGE_KEY, glassQuality);
    }
  }, [glassQuality]);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setGlassQuality = useCallback((quality: GlassQualityMode) => {
    setGlassQualityState(quality);
  }, []);

  return (
    <ThemeContext.Provider
      value={{ theme, glassQuality, setTheme, toggleTheme, setGlassQuality }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme deve ser usado dentro de ThemeProvider');
  }
  return ctx;
}
