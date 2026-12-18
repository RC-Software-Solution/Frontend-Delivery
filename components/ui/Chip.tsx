import React from 'react';
import { View } from 'react-native';
import { radius, space, status, StatusKey } from '@/theme';
import { AppText } from './AppText';

/** A status in its own colour pair (≥ 7:1), with a leading dot (v2 D6). */
export function Chip({ label, tone }: { label: string; tone: StatusKey }) {
  const { fg, bg } = status[tone];
  return (
    <View style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: space.xs, backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: space.sm + space.xs, paddingVertical: space.xs / 2 }}>
      <View testID="chip-dot" style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: fg }} />
      <AppText variant="micro" weight="bold" style={{ color: fg }}>{label}</AppText>
    </View>
  );
}
