import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { View } from 'react-native';
import { color, space, status } from '@/theme';
import { AppButton } from './AppButton';
import { AppText } from './AppText';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function EmptyState({ icon, title, message, actionLabel, onAction, tone = 'brand' }: {
  icon: IconName; title: string; message?: string; actionLabel?: string; onAction?: () => void; tone?: 'brand' | 'error';
}) {
  const disc = tone === 'error' ? status.failed : { fg: color.brandStrong, bg: color.brandSoft };
  return (
    <View style={{ alignItems: 'center', padding: space.lg, gap: space.sm }}>
      <View style={{ width: 80, height: 80, borderRadius: 40, backgroundColor: disc.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={36} color={disc.fg} />
      </View>
      <AppText variant="title" weight="bold" style={{ textAlign: 'center' }}>{title}</AppText>
      {message ? <AppText tone="muted" style={{ textAlign: 'center' }}>{message}</AppText> : null}
      {actionLabel && onAction ? <AppButton title={actionLabel} onPress={onAction} style={{ alignSelf: 'stretch', marginTop: space.md }} /> : null}
    </View>
  );
}
