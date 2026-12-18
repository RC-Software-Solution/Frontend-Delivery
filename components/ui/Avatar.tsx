import React from 'react';
import { View } from 'react-native';
import { color } from '@/theme';
import { AppText } from './AppText';

export const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  return parts.slice(0, 2).map((p) => p[0].toUpperCase()).join('');
};

export function Avatar({ name }: { name: string }) {
  return (
    <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.brandSoft, alignItems: 'center', justifyContent: 'center' }}>
      <AppText variant="caption" weight="bold" tone="brand">{initials(name)}</AppText>
    </View>
  );
}
