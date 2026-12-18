import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, StyleProp, TouchableOpacity, View, ViewStyle } from 'react-native';
import { color, radius, space, touch } from '@/theme';
import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'danger' | 'outline' | 'ink';
type IconName = React.ComponentProps<typeof Ionicons>['name'];

const look: Record<Variant, { fill: string; label: 'onBrand' | 'ink' | 'onDanger' | 'onInk'; ink: string; border?: string }> = {
  primary: { fill: color.brand, label: 'onBrand', ink: color.onBrand },
  secondary: { fill: color.field, label: 'ink', ink: color.ink },
  danger: { fill: color.danger, label: 'onDanger', ink: color.onDanger },
  outline: { fill: 'transparent', label: 'ink', ink: color.ink, border: color.ink },
  ink: { fill: color.ink, label: 'onInk', ink: color.onInk },
};

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  variant?: Variant;
  size?: 'md' | 'lg';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const inert = disabled || loading;
  const l = look[variant];
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={inert}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: inert, busy: loading }}
      style={[
        {
          minHeight: size === 'lg' ? touch.primary : touch.min,
          backgroundColor: l.fill,
          borderRadius: radius.pill,
          paddingHorizontal: space.lg,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: inert ? 0.5 : 1,
          ...(l.border ? { borderWidth: 2, borderColor: l.border } : null),
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={l.ink} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          {icon ? <Ionicons name={icon} size={24} color={l.ink} /> : null}
          <AppText weight="bold" tone={l.label}>{title}</AppText>
        </View>
      )}
    </TouchableOpacity>
  );
}
