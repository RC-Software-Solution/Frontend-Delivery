import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import type { StringKey } from '@/i18n/translate';
import { useT } from '@/services/settings/SettingsContext';
import { color, radius, shadow, space, touch } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const KEY_BY_ROUTE: Record<string, StringKey> = {
  index: 'tabs.areas',
  'pendingPayments/index': 'tabs.unpaid',
  'settings/index': 'tabs.settings',
};
const ICON_BY_ROUTE: Record<string, IconName> = {
  index: 'location-outline',
  'pendingPayments/index': 'cash-outline',
  'settings/index': 'settings-outline',
};

type Props = Pick<BottomTabBarProps, 'state' | 'descriptors' | 'emitter' | 'navigateToTab'>;

export function TabBar({ state, emitter, navigateToTab }: Props) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const tabWidth = state.routes.length ? width / state.routes.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    x.value = withSpring(tabWidth * state.index, { damping: 18, stiffness: 160 });
  }, [state.index, tabWidth, x]);

  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      style={{
        backgroundColor: color.surface,
        paddingTop: space.sm,
        paddingBottom: Math.max(insets.bottom, space.sm),
        paddingHorizontal: space.sm,
        ...shadow.bar,
      }}
    >
      <View style={{ flexDirection: 'row' }} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        {tabWidth > 0 ? (
          <Animated.View
            pointerEvents="none"
            style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: tabWidth, padding: space.xs }, pill]}
          >
            <View style={{ flex: 1, backgroundColor: color.brandSoft, borderRadius: radius.md }} />
          </Animated.View>
        ) : null}
        {state.routes.map((route, index) => {
          const selected = state.index === index;
          const label = t(KEY_BY_ROUTE[route.name] ?? 'tabs.areas');
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!selected && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected }}
              style={{ flex: 1, minHeight: touch.min, alignItems: 'center', justifyContent: 'center', paddingVertical: space.xs }}
            >
              <Ionicons
                name={(selected ? ICON_BY_ROUTE[route.name]?.replace('-outline', '') : ICON_BY_ROUTE[route.name]) as IconName}
                size={26}
                color={selected ? color.brandStrong : color.muted}
              />
              <AppText variant="caption" weight="bold" tone={selected ? 'brand' : 'muted'} maxFontSizeMultiplier={1.3}>
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
