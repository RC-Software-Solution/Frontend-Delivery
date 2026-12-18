import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { TouchableOpacity } from 'react-native';
import { color, radius, touch } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const look = {
  tint: { fill: color.brandSoft, ink: color.brandStrong },
  primary: { fill: color.brand, ink: color.onBrand },
  ink: { fill: color.ink, ink: color.onInk },
} as const;

export function IconButton({ icon, label, onPress, variant = 'tint', disabled = false }: {
  icon: IconName; label: string; onPress: () => void; variant?: keyof typeof look; disabled?: boolean;
}) {
  const l = look[variant];
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={{ minWidth: touch.min, minHeight: touch.min, borderRadius: radius.pill, backgroundColor: l.fill, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.5 : 1 }}
    >
      <Ionicons name={icon} size={26} color={l.ink} />
    </TouchableOpacity>
  );
}
