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

it('says "1 order", not "1 orders", and keeps the plural from 2 and for 0', () => {
  expect(translate('en', 'areas.orders', { orders: 1 })).toBe('1 order');
  expect(translate('en', 'areas.orders', { orders: 0 })).toBe('0 orders');
  expect(translate('en', 'areas.toDeliver', { orders: 1, parcels: 2 })).toBe('1 order · 2 parcels to deliver');
  expect(translate('en', 'stops.ordersParcels', { orders: 2, parcels: 1 })).toBe('2 orders · 1 parcel');
  expect(translate('en', 'stops.group', { address: '12 Galle Road', count: 1 })).toBe('12 Galle Road · 1 order');
  expect(translate('en', 'unpaid.outstanding', { count: 1, amount: 'Rs 450' })).toBe('Outstanding: 1 order · Rs 450');
  expect(translate('en', 'settings.logoutBlocked', { count: 1 })).toBe(
    '1 update is not sent yet. Connect to the internet to send it before logging out.',
  );
  expect(translate('en', 'version.queueWaiting', { count: 3 })).toBe(
    '3 order updates are still waiting to send. They stay on this phone and are sent after you update.',
  );
});

it('no count reads as "1 <plural>" in English', () => {
  for (const key of Object.keys(en) as (keyof typeof en)[]) {
    const ones = Object.fromEntries(placeholders(en[key]).map((p) => [p.slice(1, -1), 1]));
    expect([key, translate('en', key, ones)]).not.toEqual([key, expect.stringMatching(/\b1 (order )?(orders|parcels|updates)\b/)]);
  }
});

it('a plural form names a placeholder of its own string', () => {
  for (const key of Object.keys(en) as (keyof typeof en)[]) {
    for (const [, name] of en[key].matchAll(/\{([a-zA-Z]+):[^}]*\}/g)) expect([key, placeholders(en[key])]).toEqual([key, expect.arrayContaining([`{${name}}`])]);
  }
});

it('no English all-caps labels', () => {
  for (const v of Object.values(en)) expect(v).not.toMatch(/\b[A-Z]{3,}\b/);
});
