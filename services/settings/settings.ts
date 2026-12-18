import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Language } from '@/i18n/translate';

export type HandoverStyle = 'two_step' | 'one_tap';
export interface Settings { language: Language; handover: HandoverStyle }

export const DEFAULT_SETTINGS: Settings = { language: 'en', handover: 'two_step' };
const KEY = 'rc_settings';

export async function loadSettings(): Promise<Settings> {
  try {
    const s = JSON.parse((await AsyncStorage.getItem(KEY)) ?? 'null');
    return {
      language: s?.language === 'si' ? 'si' : 'en',
      handover: s?.handover === 'one_tap' ? 'one_tap' : 'two_step',
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(s: Settings): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(s));
}
