import en from './en';
import si from './si';

export type Language = 'en' | 'si';
export type StringKey = keyof typeof en;
export type TParams = Record<string, string | number>;

const dictionaries: Record<Language, Record<StringKey, string>> = { en, si };

// {count:order|orders} -> "order" when count is 1, else "orders". Sinhala puts the number after the noun
// ("ඇණවුම් 1"), which reads right for any count, so only the English strings use this.
const PLURAL = /\{([a-zA-Z]+):([^|{}]*)\|([^|{}]*)\}/g;

export function translate(lang: Language, key: StringKey, params?: TParams): string {
  let s = dictionaries[lang][key] ?? en[key];
  if (params) {
    s = s.replace(PLURAL, (whole, k: string, one: string, other: string) =>
      k in params ? (Number(params[k]) === 1 ? one : other) : whole,
    );
    for (const [k, v] of Object.entries(params)) s = s.split(`{${k}}`).join(String(v));
  }
  return s;
}
