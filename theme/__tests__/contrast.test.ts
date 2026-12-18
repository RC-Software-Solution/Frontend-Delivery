import { color, status, touch, type } from '@/theme';

const channel = (c: number) => {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const AAA = 7;

const textPairs: [string, string, string][] = [
  ['ink on surface', color.ink, color.surface],
  ['ink on page bg', color.ink, color.bg],
  ['ink on field', color.ink, color.field],
  ['muted on surface', color.muted, color.surface],
  ['muted on page bg', color.muted, color.bg],
  ['muted on field', color.muted, color.field],
  ['onBrand on brand fill', color.onBrand, color.brand],
  ['brandStrong on surface', color.brandStrong, color.surface],
  ['brandStrong on page bg', color.brandStrong, color.bg],
  ['brandStrong on brandSoft', color.brandStrong, color.brandSoft],
  ['danger on surface', color.danger, color.surface],
  ['onDanger on danger fill', color.onDanger, color.danger],
  ['onInk on ink fill', color.onInk, color.ink],
];

test.each(textPairs)('%s reaches 7:1', (_name, fg, bg) => {
  expect(contrast(fg, bg)).toBeGreaterThanOrEqual(AAA);
});

test.each(Object.entries(status))('status chip "%s" reaches 7:1', (_name, { fg, bg }) => {
  expect(contrast(fg, bg)).toBeGreaterThanOrEqual(AAA);
});

test('placeholders reach 4.5:1 on the field grey', () => {
  expect(contrast(color.subtle, color.field)).toBeGreaterThanOrEqual(4.5);
});

test('borders reach 3:1 (non-text)', () => {
  expect(contrast(color.border, color.surface)).toBeGreaterThanOrEqual(3);
});

test('the brand and attention fills are never text colours (they cannot pass)', () => {
  expect(contrast(color.brand, color.surface)).toBeLessThan(AAA);
  expect(contrast(color.attention, color.surface)).toBeLessThan(AAA);
});

test('rider sizes from the spec', () => {
  expect(type.micro).toBeGreaterThanOrEqual(16);
  expect(type.body).toBeGreaterThanOrEqual(18);
  expect(type.title).toBeGreaterThanOrEqual(22);
  expect(type.count).toBeGreaterThanOrEqual(40);
  expect(touch.min).toBeGreaterThanOrEqual(56);
  expect(touch.primary).toBeGreaterThanOrEqual(64);
  expect(touch.gap).toBeGreaterThanOrEqual(16);
});

test('hero text pairs reach 7:1', () => {
  expect(contrast(color.onHero, color.hero)).toBeGreaterThanOrEqual(AAA);
  expect(contrast(color.onHeroSoft, color.hero)).toBeGreaterThanOrEqual(AAA);
});

test('hero progress fill is visible on the hero (non-text 3:1)', () => {
  expect(contrast(color.heroFill, color.hero)).toBeGreaterThanOrEqual(3);
});

test('soft tinted buttons: brandStrong on tint reaches 7:1', () => {
  expect(contrast(color.brandStrong, color.tint)).toBeGreaterThanOrEqual(AAA);
});
