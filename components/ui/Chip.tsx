import React from 'react';
import { View } from 'react-native';
import { radius, space, status, StatusKey } from '@/theme';
import { AppText } from './AppText';

export function Chip({ label, tone }: { label: string; tone: StatusKey }) {
  const { fg, bg } = status[tone];
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: space.xs }}>
      <AppText variant="micro" weight="bold" style={{ color: fg }}>{label}</AppText>
    </View>
  );
}
