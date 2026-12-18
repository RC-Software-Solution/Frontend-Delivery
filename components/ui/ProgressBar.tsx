import React from 'react';
import { View } from 'react-native';
import { color, radius } from '@/theme';

export function ProgressBar({ done, total, tone = 'brand' }: { done: number; total: number; tone?: 'hero' | 'brand' }) {
  const fraction = total === 0 ? 0 : Math.min(done / total, 1);
  const track = tone === 'hero' ? color.heroTrack : color.field;
  const fill = tone === 'hero' ? color.heroFill : color.brand;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: done }}
      style={{ height: 8, borderRadius: radius.pill, backgroundColor: track, overflow: 'hidden' }}
    >
      <View style={{ width: `${fraction * 100}%`, height: 8, backgroundColor: fill }} />
    </View>
  );
}
