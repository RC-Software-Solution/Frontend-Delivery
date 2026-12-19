import { Stack } from 'expo-router';
import React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { VersionGate } from '@/components/VersionGate';
import { QueueRunner } from '@/hooks/useActionQueue';
import { OtaUpdater } from '@/hooks/useOtaUpdates';
import { SettingsProvider } from '@/services/settings/SettingsContext';
import { color } from '@/theme';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: color.bg }}>
      <SettingsProvider>
        <QueueRunner />
        <OtaUpdater />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }}>
          <Stack.Screen name="index" />
          <Stack.Screen name="(routes)/login/index" />
          <Stack.Screen name="(routes)/stops/index" />
          <Stack.Screen name="(routes)/manage-areas/index" />
          <Stack.Screen name="(tabs)" />
        </Stack>
        {/* After the navigator so it draws on top; it blocks new work, never the queue (M7) */}
        <VersionGate />
      </SettingsProvider>
    </GestureHandlerRootView>
  );
}
