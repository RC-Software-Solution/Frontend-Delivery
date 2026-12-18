import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { authService } from '@/services';
import { QueueItem, getQueue, onAuthRequired, onSent, setQueueUser, subscribe, waitingCount } from '@/services/delivery/actionQueue';
import { sendNow } from '@/services/delivery/sendQueued';
import { useT } from '@/services/settings/SettingsContext';

const RETRY_MS = 15_000;

export function useActionQueue(): QueueItem[] {
  const [items, setItems] = useState<QueueItem[]>([]);
  useEffect(() => {
    let alive = true;
    getQueue().then((q) => alive && setItems(q));
    const off = subscribe((q) => setItems([...q]));
    return () => { alive = false; off(); };
  }, []);
  return items;
}

/**
 * Items the server accepted while this screen was showing. A screen overlays them until a load that
 * started after they were sent has arrived (`loaded(startedAt)`), so a card never flashes back.
 */
export function useSentSinceLoad(): { sent: QueueItem[]; loaded: (startedAt: number) => void } {
  const [sent, setSent] = useState<{ item: QueueItem; at: number }[]>([]);
  useEffect(() => onSent((item) => setSent((s) => [...s, { item, at: Date.now() }])), []);
  const loaded = useCallback((startedAt: number) => setSent((s) => (s.length ? s.filter((x) => x.at >= startedAt) : s)), []);
  const items = useMemo(() => sent.map((x) => x.item), [sent]);
  return { sent: items, loaded };
}

/** Mounted once at the root. Sends on start, on return to the foreground, and every 15 s while anything waits. */
export function QueueRunner(): null {
  const items = useActionQueue();
  const waiting = waitingCount(items) > 0;
  const t = useT();

  useEffect(() => {
    let alive = true;
    // The queue belongs to the signed-in driver (v2 A3); a driver signing in later sets it from Login.
    authService.getCurrentUser()
      .then((user) => alive && user ? setQueueUser(user.id) : undefined)
      .catch(() => undefined)
      .finally(() => { if (alive) sendNow(); });
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') sendNow(); });
    return () => { alive = false; sub.remove(); };
  }, []);

  useEffect(() => {
    // v2 A1: the server no longer accepts this sign-in. The updates stay on the phone until the driver signs in again.
    return onAuthRequired(() => {
      Alert.alert(t('queue.signInTitle'), t('queue.signInMessage'), [
        { text: t('queue.signIn'), onPress: () => router.replace('/(routes)/login') },
      ]);
    });
  }, [t]);

  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => { sendNow(); }, RETRY_MS);
    return () => clearInterval(timer);
  }, [waiting]);

  return null;
}
