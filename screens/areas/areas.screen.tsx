import { useKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AreaHero } from '@/components/areas/AreaHero';
import { AreaRow } from '@/components/areas/AreaRow';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useActionQueue } from '@/hooks/useActionQueue';
import type { DeliverySession } from '@/services';
import { waitingCount } from '@/services/delivery/actionQueue';
import { AreaRow as AreaRowData, Overview, loadOverview } from '@/services/delivery/areaOverview';
import { formatAmount } from '@/services/delivery/orderView';
import { sendNow } from '@/services/delivery/sendQueued';
import { useT } from '@/services/settings/SettingsContext';
import { color, radius, space, status, touch } from '@/theme';

const isOffline = (e: any) => e?.status === 0 && e?.code === 'NETWORK_ERROR';

/** The screen on the handlebar: every area the driver holds in a meal, and what is left in each (spec §6.2, v2 D1). */
export default function AreasScreen() {
  useKeepAwake();
  const t = useT();
  const queue = useActionQueue();
  const waiting = waitingCount(queue);

  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const chosen = useRef<number | null>(null);
  const loadSeq = useRef(0);

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    try {
      const next = await loadOverview(chosen.current);
      if (seq !== loadSeq.current) return; // a newer load won
      setOverview(next);
      setError(null);
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setError(e);
    }
  }, []);

  // Spec §6.6: focusing Areas also sends anything waiting
  useFocusEffect(useCallback(() => { load(); sendNow(); }, [load]));

  // The server's counts change once waiting updates are sent: reload when the waiting count drops.
  const lastWaiting = useRef(waiting);
  useEffect(() => {
    if (waiting < lastWaiting.current) load();
    lastWaiting.current = waiting;
  }, [waiting, load]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const chooseMeal = (s: DeliverySession) => {
    chosen.current = s.id;
    setOverview((o) => (o ? { ...o, session: s, rows: [] } : o));
    load();
  };

  const session = overview?.session ?? null;
  const rows = overview?.rows ?? [];
  const heroId = useMemo(() => rows.find((r) => (r.summary?.to_deliver.orders ?? 0) > 0)?.areaId ?? null, [rows]);

  const open = (r: AreaRowData) => {
    if (!session) return;
    router.push({
      pathname: '/(routes)/stops',
      params: { areaId: String(r.areaId), area: r.name, sessionId: String(session.id), mealTime: session.meal_time, date: session.date },
    });
  };
  // Manage areas opens on the meal the driver is looking at
  const manage = () => router.push(session ? { pathname: '/(routes)/manage-areas', params: { sessionId: String(session.id) } } : '/(routes)/manage-areas');

  const header = (
    <View style={{ gap: space.md, paddingBottom: space.md }}>
      <AppText variant="h1" weight="bold" accessibilityRole="header">{t('areas.title')}</AppText>
      {overview && overview.sessions.length > 1 ? (
        <View style={{ flexDirection: 'row', backgroundColor: color.field, borderRadius: radius.pill, padding: space.xs }}>
          {overview.sessions.map((s) => {
            const selected = s.id === session?.id;
            return (
              <Pressable
                key={s.id}
                onPress={() => chooseMeal(s)}
                accessibilityRole="button"
                accessibilityLabel={t(`meal.${s.meal_time}`)}
                accessibilityState={{ selected }}
                style={{
                  flex: 1,
                  minHeight: touch.min - space.sm,
                  borderRadius: radius.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: selected ? color.brand : 'transparent',
                }}
              >
                <AppText weight="bold" tone={selected ? 'onBrand' : 'ink'} numberOfLines={1}>{t(`meal.${s.meal_time}`)}</AppText>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {session ? <AppText tone="muted">{`${t(`meal.${session.meal_time}`)} · ${t(`session.${session.state}`)}`}</AppText> : null}
      {waiting > 0 ? (
        <View
          accessibilityRole="alert"
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: status.waiting.bg, borderRadius: radius.md, padding: space.md, borderLeftWidth: 6, borderLeftColor: color.attention }}
        >
          <AppText weight="bold" style={{ color: status.waiting.fg }}>{t('queue.waiting', { count: waiting })}</AppText>
        </View>
      ) : null}
    </View>
  );

  const doneLine = (r: AreaRowData) =>
    t('areas.done', {
      delivered: r.summary?.delivered.orders ?? 0,
      collected: t('common.amount', { amount: formatAmount(r.summary?.collected.amount ?? 0) }),
    });

  const renderRow = ({ item: r }: { item: AreaRowData }) => {
    const s = r.summary;
    const handled = (s?.delivered.orders ?? 0) + (s?.failed.orders ?? 0);
    const props = {
      name: r.name,
      orders: s?.to_deliver.orders ?? 0,
      parcels: s?.to_deliver.parcels ?? 0,
      delivered: handled,
      total: handled + (s?.to_deliver.orders ?? 0),
      doneLine: doneLine(r),
      onPress: () => open(r),
    };
    if (r.areaId === heroId) return <AreaHero {...props} />;
    return <AreaRow {...props} error={r.summary ? undefined : t('areas.countError')} />;
  };

  let body: React.ReactNode = null;
  if (!overview && !error) {
    body = (
      <View testID="areas-loading" style={{ gap: space.md }} accessibilityLabel={t('common.loading')}>
        <Skeleton height={200} />
        <Skeleton height={110} />
        <Skeleton height={110} />
      </View>
    );
  } else if (!overview && error) {
    body = (
      <EmptyState
        tone="error"
        icon="cloud-offline-outline"
        title={t('areas.loadError')}
        message={t(isOffline(error) ? 'common.offline' : 'common.serverError')}
        actionLabel={t('common.tryAgain')}
        onAction={load}
      />
    );
  } else if (overview && !overview.session) {
    body = <EmptyState icon="calendar-outline" title={t('areas.noSession')} actionLabel={t('common.refresh')} onAction={load} />;
  } else if (overview && overview.session && overview.session.mine.length === 0) {
    body = <EmptyState icon="map-outline" title={t('areas.noAreas')} actionLabel={t('areas.manage')} onAction={manage} />;
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: color.bg }}>
      <FlatList
        data={body ? [] : rows}
        keyExtractor={(r) => String(r.areaId)}
        renderItem={renderRow}
        ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
        ListHeaderComponent={header}
        ListEmptyComponent={body ? <View>{body}</View> : undefined}
        ListFooterComponent={
          !body && rows.length ? (
            <AppButton title={t('areas.manage')} variant="outline" onPress={manage} style={{ marginTop: space.lg }} />
          ) : undefined
        }
        contentContainerStyle={{ padding: space.md, paddingBottom: space.xl }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.brandStrong} colors={[color.brandStrong]} />}
      />
    </SafeAreaView>
  );
}
