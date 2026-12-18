import React from 'react';
import { Text, TextProps } from 'react-native';
import { color, type } from '@/theme';

const tones = {
  ink: color.ink,
  muted: color.muted,
  brand: color.brandStrong, // the fill green fails contrast as text
  danger: color.danger,
  onBrand: color.onBrand,
  onInk: color.onInk,
  onDanger: color.onDanger,
} as const;

const weights = { regular: '400', semibold: '600', bold: '700' } as const;

// The big sizes stop growing at 1.3x so a handlebar screen keeps its layout; body text scales freely.
const capped: Partial<Record<keyof typeof type, number>> = { h1: 1.3, count: 1.3 };

export type AppTextProps = TextProps & {
  variant?: keyof typeof type;
  tone?: keyof typeof tones;
  weight?: keyof typeof weights;
};

export function AppText({ variant = 'body', tone = 'ink', weight = 'regular', style, ...rest }: AppTextProps) {
  return (
    <Text
      maxFontSizeMultiplier={capped[variant]}
      style={[{ fontSize: type[variant], color: tones[tone], fontWeight: weights[weight] }, style]}
      {...rest}
    />
  );
}
