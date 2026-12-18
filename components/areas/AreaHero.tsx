import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { useT } from '@/services/settings/SettingsContext';
import { color, radius, shadow, space, touch } from '@/theme';

export interface AreaCardProps {
  name: string;
  orders: number;
  parcels: number;
  /** Orders handled (delivered or failed) and the area's total, for the progress bar */
  delivered: number;
  total: number;
  /** "5 delivered · Rs 2,250.00 collected" */
  doneLine: string;
  onPress: () => void;
}

/** The next area to ride to: the one glance target on the handlebar (v2 D1). */
export function AreaHero({ name, orders, parcels, delivered, total, doneLine, onPress }: AreaCardProps) {
  const t = useT();
  const ordersText = t('areas.orders', { orders });
  const parcelsText = t('areas.parcels', { parcels });
  return (
    <Pressable
      testID="area-hero"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${ordersText}, ${parcelsText}`}
      style={({ pressed }) => ({
        backgroundColor: color.hero,
        borderRadius: radius.lg,
        padding: space.lg,
        gap: space.sm,
        minHeight: touch.primary,
        opacity: pressed ? 0.9 : 1,
        ...shadow.card,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <AppText variant="title" weight="bold" tone="onHero" style={{ flexShrink: 1 }}>{name}</AppText>
        <Ionicons name="chevron-forward" size={28} color={color.onHero} />
      </View>
      <AppText testID="area-hero-orders" variant="count" weight="bold" tone="onHero" numberOfLines={1} adjustsFontSizeToFit style={{ fontVariant: ['tabular-nums'] }}>
        {ordersText}
      </AppText>
      <AppText tone="onHeroSoft" weight="semibold">{parcelsText}</AppText>
      <View style={{ marginTop: space.sm }}>
        <ProgressBar done={delivered} total={total} tone="hero" />
      </View>
      <AppText variant="caption" tone="onHeroSoft" style={{ fontVariant: ['tabular-nums'] }}>{doneLine}</AppText>
    </Pressable>
  );
}
