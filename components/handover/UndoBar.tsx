import React from 'react';
import { View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { useT } from '@/services/settings/SettingsContext';
import { color, radius, shadow, space } from '@/theme';

/** One-tap style: the shared Undo bar. Rapid handovers share it; Undo takes back the newest one (v2 D4). */
export function UndoBar({ count, secondsLeft, lastLine, onUndo }: { count: number; secondsLeft: number; lastLine: string; onUndo: () => void }) {
  const t = useT();
  if (count === 0) return null;
  return (
    <View
      testID="undo-bar"
      accessibilityLiveRegion="polite"
      style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: color.ink, borderRadius: radius.lg, padding: space.md, ...shadow.bar }}
    >
      <View style={{ flex: 1 }}>
        <AppText weight="bold" tone="onInk">{count === 1 ? lastLine : t('handover.pending', { count })}</AppText>
        <AppText variant="caption" tone="onInk">{t('handover.sendingIn', { seconds: secondsLeft })}</AppText>
      </View>
      <AppButton title={t('handover.undo')} variant="primary" size="lg" icon="arrow-undo" onPress={onUndo} />
    </View>
  );
}
