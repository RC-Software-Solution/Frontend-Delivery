// Ratios measured 2026-10-29 (spec §6.9). Text pairs reach 7:1 for sunlight; theme/__tests__/contrast.test.ts enforces it.
export const color = {
  brand: '#69bf70', // FILL ONLY: 2.26:1 on white
  onBrand: '#0A0A0F', // text on the brand fill, 8.73:1
  brandStrong: '#1B5E20', // green text and icons, 7.87:1 on white
  brandSoft: '#EEF7EF', // tinted brand background
  ink: '#0A0A0F',
  onInk: '#FFFFFF',
  muted: '#4A4A4A', // secondary text, 8.86:1 on white
  subtle: '#5A5A5A', // placeholders only, 5.94:1 on field
  bg: '#F3F5F0', // Admin "Paper"
  surface: '#FFFFFF',
  field: '#ECEFEA',
  border: '#8A968C', // non-text, 3.08:1
  danger: '#A12622', // 7.46:1 on white
  onDanger: '#FFFFFF',
  attention: '#E0A100', // amber FILL ONLY (icons, bars): needs a human
  scrim: 'rgba(10,10,15,0.55)', // sheet backdrop, not a text colour
  // v2 (D1, D2)
  hero: '#1B5E20', // Areas hero card fill (= brandStrong)
  onHero: '#FFFFFF', // 7.87:1 on hero
  onHeroSoft: '#F1FAF2', // secondary text on hero, 7.38:1
  heroTrack: 'rgba(255,255,255,0.25)', // progress track on hero (decorative)
  heroFill: '#69bf70', // progress fill on hero, 3.48:1 (non-text)
  tint: '#EEF7EF', // soft secondary buttons (= brandSoft)
} as const;

// Chips: driver-facing statuses and payment states. Every pair ≥ 7:1.
export const status = {
  waiting: { fg: '#6B4500', bg: '#FFF3D6' },
  on_the_way: { fg: '#4A2390', bg: '#EFE7FB' },
  delivered: { fg: '#14501A', bg: '#E4F4E6' },
  failed: { fg: '#8E1F1B', bg: '#FDE8E7' },
  cancelled: { fg: '#3D3D3D', bg: '#EEEEEE' },
  paid: { fg: '#14501A', bg: '#E4F4E6' },
  unpaid: { fg: '#6B4500', bg: '#FFF3D6' },
} as const;
export type StatusKey = keyof typeof status;

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 20, pill: 999 } as const;
export const type = { micro: 16, caption: 16, body: 18, title: 22, h1: 28, count: 40 } as const;
export const touch = { min: 56, primary: 64, gap: 16 } as const;

export const shadow = {
  card: { elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.08, shadowRadius: 3 },
  bar: { elevation: 6, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 8 },
} as const;

export const theme = { color, status, space, radius, type, touch, shadow };
