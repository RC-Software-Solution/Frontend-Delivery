import { Stack, type ErrorBoundaryProps } from 'expo-router';
import React, { useEffect } from 'react';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { EmptyState } from '@/components/ui/EmptyState';
import { VersionGate } from '@/components/VersionGate';
import { QueueRunner } from '@/hooks/useActionQueue';
import { OtaUpdater } from '@/hooks/useOtaUpdates';
import { initSentry, reportError } from '@/services/monitoring/sentry';
import { SettingsProvider, useT } from '@/services/settings/SettingsContext';
import { color } from '@/theme';

// Error and crash reporting, before anything renders. Does nothing unless EXPO_PUBLIC_SENTRY_DSN was set at build time.
initSentry();

// Shown instead of a blank screen after a render error, and reported to Sentry when it is on. It replaces the whole
// tree, providers included, so it needs none of them (useT falls back to English without SettingsProvider). Saved
// driver updates stay in the action queue, which sends them once the app runs again.
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const t = useT();
  useEffect(() => {
    reportError(error);
  }, [error]);
  return (
    <View style={{ flex: 1, justifyContent: 'center', backgroundColor: color.bg }}>
      <EmptyState tone="error" icon="alert-circle-outline" title={t('common.serverError')} actionLabel={t('common.tryAgain')} onAction={retry} />
    </View>
  );
}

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
