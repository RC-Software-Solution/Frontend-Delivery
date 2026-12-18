import React, { useEffect } from 'react';
import { DimensionValue } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { color, radius } from '@/theme';

/** A grey block standing in for content while it loads; it pulses (opacity only) unless reduce motion is on. */
export function Skeleton({ width = '100%', height }: { width?: DimensionValue; height: number }) {
  const reduce = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (reduce) return;
    opacity.value = withRepeat(withTiming(0.45, { duration: 700 }), -1, true);
    return () => cancelAnimation(opacity);
  }, [reduce, opacity]);
  const pulse = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return <Animated.View testID="skeleton" style={[{ width, height, borderRadius: radius.lg, backgroundColor: color.field }, pulse]} />;
}
