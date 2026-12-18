import React from 'react';
import { DimensionValue, View } from 'react-native';
import { color, radius } from '@/theme';

/** A grey block standing in for content while it loads. */
export function Skeleton({ width = '100%', height }: { width?: DimensionValue; height: number }) {
  return <View testID="skeleton" style={{ width, height, borderRadius: radius.lg, backgroundColor: color.field }} />;
}
