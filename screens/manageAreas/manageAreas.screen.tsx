import React from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText } from '@/components/ui/AppText';
import { useT } from '@/services/settings/SettingsContext';
import { color, space } from '@/theme';

// Placeholder: built in a later task of the driver UI plan.
export default function ManageAreasScreen() {
  const t = useT();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg, padding: space.md }}>
      <AppText variant="h1" weight="bold">{t('manage.title')}</AppText>
    </SafeAreaView>
  );
}
