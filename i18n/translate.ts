import en from './en';
import si from './si';

export type Language = 'en' | 'si';
export type StringKey = keyof typeof en;
export type TParams = Record<string, string | number>;

const dictionaries: Record<Language, Record<StringKey, string>> = { en, si };

export function translate(lang: Language, key: StringKey, params?: TParams): string {
  let s = dictionaries[lang][key] ?? en[key];
  if (params) for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
