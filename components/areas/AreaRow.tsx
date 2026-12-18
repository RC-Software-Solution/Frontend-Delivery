import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useT } from '@/services/settings/SettingsContext';
import { color, radius, shadow, space, touch } from '@/theme';
import type { AreaCardProps } from './AreaHero';

/** Every area that is not the hero: compact, with progress and a check when finished (v2 D1). */
export function AreaRow({ name, orders, parcels, delivered, total, doneLine, onPress, error }: AreaCardProps & { error?: string }) {
  const t = useT();
  const finished = !error && orders === 0 && delivered > 0;
  const line = error ?? (finished ? t('areas.allDelivered') : t('stops.ordersParcels', { orders, parcels }));
  return (
    <Pressable
      testID={`area-row-${name}`}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${line}`}
      style={({ pressed }) => ({
        backgroundColor: color.surface,
        borderRadius: radius.lg,
        paddingHorizontal: space.md,
        paddingVertical: space.md,
        gap: space.sm,
        minHeight: touch.min,
        opacity: pressed ? 0.85 : 1,
        ...shadow.card,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <AppText variant="title" weight="bold">{name}</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
            {finished ? <Ionicons name="checkmark-circle" size={22} color={color.brandStrong} /> : null}
            <AppText weight="bold" tone={error ? 'danger' : finished ? 'brand' : 'ink'} style={{ fontVariant: ['tabular-nums'], flexShrink: 1 }}>{line}</AppText>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={24} color={color.muted} />
      </View>
      {error ? null : (
        <>
          <ProgressBar done={delivered} total={total} />
          <AppText variant="caption" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>{doneLine}</AppText>
        </>
      )}
    </Pressable>
  );
}
