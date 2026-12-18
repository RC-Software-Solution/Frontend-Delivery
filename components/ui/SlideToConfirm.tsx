import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { hapticTap } from '@/services/haptics';
import { color, radius, touch } from '@/theme';
import { AppText } from './AppText';
import { shouldConfirm } from './slide';

const THUMB = touch.primary;

export function SlideToConfirm({ label, onConfirm, disabled = false }: { label: string; onConfirm: () => void; disabled?: boolean }) {
  const [width, setWidth] = React.useState(0);
  const x = useSharedValue(0);
  const fire = React.useCallback(() => {
    hapticTap();
    onConfirm();
  }, [onConfirm]);

  const pan = Gesture.Pan()
    .enabled(!disabled && width > 0)
    .onUpdate((e) => {
      x.value = Math.max(0, Math.min(e.translationX, width - THUMB));
    })
    .onEnd((e) => {
      // shouldConfirm is a worklet: a plain JS function called here aborts the app (Reanimated 4)
      if (shouldConfirm(e.translationX, width, THUMB)) scheduleOnRN(fire);
      x.value = withSpring(0);
    });

  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      accessibilityActions={[{ name: 'activate', label }]}
      onAccessibilityAction={() => !disabled && fire()}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ height: THUMB, borderRadius: radius.pill, backgroundColor: color.brandSoft, justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}
    >
      <AppText weight="bold" tone="brand" style={{ textAlign: 'center', paddingLeft: THUMB }}>{label}</AppText>
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ position: 'absolute', left: 0, width: THUMB, height: THUMB, borderRadius: radius.pill, backgroundColor: color.brand, alignItems: 'center', justifyContent: 'center' }, thumbStyle]}>
          <Ionicons name="chevron-forward" size={30} color={color.onBrand} />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
