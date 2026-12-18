import en from '../en';
import si from '../si';
import { translate } from '../translate';

const placeholders = (s: string) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort();

it('English and Sinhala have exactly the same keys', () => {
  expect(Object.keys(si).sort()).toEqual(Object.keys(en).sort());
});

it('no string is empty, and both languages use the same placeholders', () => {
  for (const key of Object.keys(en) as (keyof typeof en)[]) {
    expect(en[key].trim()).not.toBe('');
    expect(si[key].trim()).not.toBe('');
    expect(placeholders(si[key])).toEqual(placeholders(en[key]));
  }
});

it('fills placeholders, repeatedly', () => {
  expect(translate('en', 'areas.toDeliver', { orders: 8, parcels: 12 })).toBe('8 orders · 12 parcels to deliver');
  expect(translate('si', 'areas.toDeliver', { orders: 8, parcels: 12 })).toContain('8');
});

it('no English all-caps labels', () => {
  for (const v of Object.values(en)) expect(v).not.toMatch(/\b[A-Z]{3,}\b/);
});
