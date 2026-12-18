import en from '@/i18n/en';
import { PRESET_REASONS, UNDO_MS } from '../failReasons';

it('presets are sent in English, exactly as the English labels', () => {
  expect(PRESET_REASONS.map((r) => r.sent)).toEqual(['Customer not there', 'Phone not answered', 'Wrong address', 'Refused the order']);
  for (const r of PRESET_REASONS) expect(en[r.key]).toBe(r.sent);
});

it('the undo window is 5 seconds', () => {
  expect(UNDO_MS).toBe(5000);
});
