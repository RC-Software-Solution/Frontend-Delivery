import { compareVersions, isBelow, parseVersion } from '../semver';

it.each([
  ['1.0.0', '1.0.0', 0],
  ['1.0.0', '1.0.1', -1],
  ['1.2.0', '1.10.0', -1], // numeric, not string, order
  ['2.0.0', '1.99.99', 1],
  ['1.2', '1.2.0', 0], // missing parts are 0
  ['1', '1.0.1', -1],
  ['v1.4.0', '1.4.0', 0],
  [' 1.4.0 ', '1.4.0', 0],
  ['1.0.0-beta.1', '1.0.0', -1], // a pre-release is below its release
  ['1.0.0-alpha', '1.0.0-beta', -1],
  ['1.0.0-beta.2', '1.0.0-beta.11', -1],
  ['1.0.0-1', '1.0.0-alpha', -1], // numeric identifiers rank below text
  ['1.0.0-beta', '1.0.0-beta.1', -1],
  ['1.0.0+build.7', '1.0.0', 0], // build metadata is ignored
  ['0.0.0', '0.0.0', 0],
])('compareVersions(%s, %s) = %s', (a, b, expected) => {
  expect(compareVersions(a, b)).toBe(expected);
  expect(compareVersions(b, a)).toBe(expected === 0 ? 0 : -expected);
});

it.each([undefined, null, '', 'latest', '1.x', '1..2', '1.2.3.4', 12, {}])('%p is not a version', (v) => {
  expect(parseVersion(v)).toBeNull();
  expect(compareVersions(v, '1.0.0')).toBeNull();
  expect(isBelow(v, '1.0.0')).toBe(false);
  expect(isBelow('1.0.0', v)).toBe(false);
});

it('isBelow is strict', () => {
  expect(isBelow('1.0.0', '1.0.1')).toBe(true);
  expect(isBelow('1.0.1', '1.0.1')).toBe(false);
  expect(isBelow('1.0.2', '1.0.1')).toBe(false);
});
