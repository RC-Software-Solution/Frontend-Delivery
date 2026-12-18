import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { StringKey, TParams, translate } from '@/i18n/translate';
import { DEFAULT_SETTINGS, Settings, loadSettings, saveSettings } from './settings';

interface Value { settings: Settings; update: (patch: Partial<Settings>) => Promise<void>; ready: boolean }

const SettingsContext = createContext<Value>({ settings: DEFAULT_SETTINGS, update: async () => {}, ready: true });

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  // A state updater may run after this call returns; the ref is what gets saved.
  const current = useRef<Settings>(DEFAULT_SETTINGS);

  useEffect(() => {
    let alive = true;
    loadSettings().then((s) => {
      if (!alive) return;
      current.current = s;
      setSettings(s);
      setReady(true);
    });
    return () => { alive = false; };
  }, []);

  const update = useCallback(async (patch: Partial<Settings>) => {
    const next = { ...current.current, ...patch };
    current.current = next;
    setSettings(next);
    await saveSettings(next);
  }, []);

  const value = useMemo(() => ({ settings, update, ready }), [settings, update, ready]);
  // Hold the first paint until the stored language is known, so a Sinhala user never sees English flash.
  return <SettingsContext.Provider value={value}>{ready ? children : null}</SettingsContext.Provider>;
}

export const useSettings = () => useContext(SettingsContext);

export function useT() {
  const { settings } = useSettings();
  return useCallback((key: StringKey, params?: TParams) => translate(settings.language, key, params), [settings.language]);
}
