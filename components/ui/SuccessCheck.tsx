import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import Animated, { runOnJS, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { color } from '@/theme';

const DURATION = 400;

/** A check that grows in and fades in, then reports done (opacity and transform only; v2 D5). */
export function SuccessCheck({ onDone, size = 72 }: { onDone: () => void; size?: number }) {
  const reduce = useReducedMotion();
  const progress = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    if (reduce) {
      const timer = setTimeout(onDone, DURATION);
      return () => clearTimeout(timer);
    }
    progress.value = withTiming(1, { duration: DURATION / 2 }, (finished) => {
      if (finished) runOnJS(onDone)();
    });
  }, [reduce, progress, onDone]);
  const style = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ scale: 0.6 + 0.4 * progress.value }] }));
  return (
    <Animated.View
      testID="success-check"
      style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <Ionicons name="checkmark" size={size * 0.6} color={color.onBrand} />
    </Animated.View>
  );
}
