import { shouldConfirm } from '../ui/slide';

it('confirms only near the end of the track', () => {
  expect(shouldConfirm(0, 300, 64)).toBe(false);
  expect(shouldConfirm(100, 300, 64)).toBe(false);
  expect(shouldConfirm(212, 300, 64)).toBe(false); // 90% of 236 is 212.4
  expect(shouldConfirm(212.5, 300, 64)).toBe(true);
  expect(shouldConfirm(236, 300, 64)).toBe(true);
});
