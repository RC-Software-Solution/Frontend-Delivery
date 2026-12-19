import React, { useState } from 'react';
import { Linking, Modal, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useActionQueue } from '@/hooks/useActionQueue';
import { useVersionGate } from '@/hooks/useVersionGate';
import { waitingCount } from '@/services/delivery/actionQueue';
import type { Gate } from '@/services/appVersion/versionGate';
import { useT } from '@/services/settings/SettingsContext';
import { color, space } from '@/theme';

const open = (url: string) => { Linking.openURL(url).catch(() => undefined); };

/**
 * Covers the app when this version is below the server's min_version (M7). It only blocks new work:
 * QueueRunner stays mounted beside it, so updates already queued keep sending.
 */
export function UpdateRequired({ updateUrl }: { updateUrl: string | null }) {
  const t = useT();
  const waiting = waitingCount(useActionQueue());
  return (
    // onRequestClose does nothing: Android's back button must not close it
    <Modal visible animationType="fade" onRequestClose={() => undefined} statusBarTranslucent>
      <View accessibilityViewIsModal style={{ flex: 1, backgroundColor: color.bg, justifyContent: 'center', padding: space.lg }}>
        <EmptyState
          icon="cloud-download-outline"
          title={t('version.requiredTitle')}
          message={t('version.requiredMessage')}
          actionLabel={updateUrl ? t('version.update') : undefined}
          onAction={updateUrl ? () => open(updateUrl) : undefined}
        />
        {updateUrl ? null : <AppText tone="muted" style={{ textAlign: 'center' }}>{t('version.fromStore')}</AppText>}
        {waiting > 0 ? (
          <AppText tone="muted" style={{ textAlign: 'center', marginTop: space.md }}>{t('version.queueWaiting', { count: waiting })}</AppText>
        ) : null}
      </View>
    </Modal>
  );
}

/** A newer version exists but this one still works: a note the driver can dismiss until the next launch. */
export function UpdateAvailable({ updateUrl, onDismiss }: { updateUrl: string | null; onDismiss: () => void }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, top: insets.top + space.sm, paddingHorizontal: space.md }}>
      <Card accessibilityRole="alert" style={{ gap: space.sm, shadowOpacity: 0.16 }}>
        <AppText weight="bold">{t('version.availableTitle')}</AppText>
        <AppText tone="muted">{updateUrl ? t('version.availableMessage') : t('version.fromStore')}</AppText>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          {updateUrl ? <AppButton title={t('version.update')} onPress={() => open(updateUrl)} style={{ flex: 1 }} /> : null}
          <AppButton title={t('version.later')} variant="secondary" onPress={onDismiss} style={{ flex: 1 }} />
        </View>
      </Card>
    </View>
  );
}

export function VersionGateView({ gate }: { gate: Gate }) {
  // Dismissing hides the note for that latest version until the app restarts
  const [dismissed, setDismissed] = useState<string | null>(null);
  if (gate.kind === 'required') return <UpdateRequired updateUrl={gate.updateUrl} />;
  if (gate.kind === 'available' && dismissed !== gate.latest) {
    return <UpdateAvailable updateUrl={gate.updateUrl} onDismiss={() => setDismissed(gate.latest)} />;
  }
  return null;
}

/** Mounted once at the root, after the navigator so it draws on top. */
export function VersionGate() {
  return <VersionGateView gate={useVersionGate()} />;
}
