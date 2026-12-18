import React from 'react';
import { View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { useT } from '@/services/settings/SettingsContext';
import { space } from '@/theme';

/** "Mark paid? Kasun · #6D7T · Rs 450.00" with the action and Back. Lives inside a Sheet. */
export function ConfirmBody({ title, line, confirmLabel, onConfirm, onBack }: { title: string; line: string; confirmLabel: string; onConfirm: () => void; onBack: () => void }) {
  const t = useT();
  return (
    <View testID="confirm-sheet" style={{ gap: space.md }}>
      <AppText variant="title" weight="bold">{title}</AppText>
      <AppText tone="muted">{line}</AppText>
      <AppButton title={confirmLabel} size="lg" onPress={onConfirm} />
      <AppButton title={t('common.back')} variant="outline" onPress={onBack} />
    </View>
  );
}
