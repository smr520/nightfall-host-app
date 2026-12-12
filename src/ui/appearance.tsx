import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { dayTheme, nightTheme, type Theme } from '../theme';

type Mode = 'system' | 'light' | 'dark';
const key = 'nightfall.appearance.v1';
export const ThemeContext = createContext(dayTheme);
const Settings = createContext<{ mode: Mode; change: (mode: Mode) => void; error: boolean }>({ mode: 'system', change: () => {}, error: false });
export const useTheme = () => useContext(ThemeContext);
export const useAppearance = () => useContext(Settings);

// Compile once per palette. Theme changes keep forms, drafts and clocks mounted.
export function themedStyles<T>(create: (theme: Theme) => T) {
  const day = create(dayTheme);
  const night = create(nightTheme);
  return function useStyles() { return useTheme().dark ? night : day; };
}

async function storage() {
  if (Platform.OS === 'web') return window.localStorage;
  return (await import('expo-sqlite/kv-store')).default;
}

export function AppearanceProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setMode] = useState<Mode>('system');
  const [error, setError] = useState(false);
  const changed = useRef(false);
  const queue = useRef(Promise.resolve());
  useEffect(() => {
    let live = true;
    storage().then(store => store.getItem(key)).then(value => {
      if (live && !changed.current && (value === 'light' || value === 'dark')) setMode(value);
    }).catch(() => { if (live && !changed.current) setError(true); });
    return () => { live = false; };
  }, []);
  const change = (next: Mode) => {
    changed.current = true;
    setMode(next);
    queue.current = queue.current.then(async () => {
      await (await storage()).setItem(key, next);
      setError(false);
    }).catch(() => setError(true));
  };
  const dark = mode === 'system' ? system === 'dark' : mode === 'dark';
  return <Settings.Provider value={{ mode, change, error }}>
    <ThemeContext.Provider value={dark ? nightTheme : dayTheme}>{children}</ThemeContext.Provider>
  </Settings.Provider>;
}
