import { useKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, RefreshControl, SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StopCard } from '@/components/stops/StopCard';
import { isHostelStop } from '@/components/stops/stopCardState';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { SearchField } from '@/components/ui/SearchField';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import { useActionQueue } from '@/hooks/useActionQueue';
import { DeliveryOrder, DriverSummary, ErrorUtils, MealTime, deliveryService, menuApi } from '@/services';
import { dismiss, waitingCount } from '@/services/delivery/actionQueue';
import { OrderFilter, formatAmount, needsStart, statusGroup } from '@/services/delivery/orderView';
import { ShownOrder, duplicateNameKeys, groupByAddress, matchesStop, nameKey, overlayQueue } from '@/services/delivery/stopView';
import { useSettings, useT } from '@/services/settings/SettingsContext';
import { color, radius, space, touch } from '@/theme';

const FILTERS: OrderFilter[] = ['to_deliver', 'delivered', 'failed', 'all'];
const isOffline = (e: any) => e?.status === 0 && e?.code === 'NETWORK_ERROR';
const noop = () => undefined;

export interface StopsHandlers {
  onDelivered: (o: ShownOrder) => void;
  onDeliveredPaid: (o: ShownOrder) => void;
  onDeliveredNotPaid: (o: ShownOrder) => void;
  onFailed: (o: ShownOrder) => void;
  onMore: (o: ShownOrder) => void;
}

/** One area in one meal, in the driver's hand (spec §6.3, v2 D3). */
export default function StopsScreen() {
  useKeepAwake();
  const t = useT();
  const { settings } = useSettings();
  const params = useLocalSearchParams<{ areaId: string; area: string; sessionId: string; mealTime: MealTime; date: string }>();
  const areaId = Number(params.areaId);
  const sessionId = Number(params.sessionId);
  const mealTime = params.mealTime;
  const date = params.date;

  const queue = useActionQueue();
  const waiting = waitingCount(queue);

  const [orders, setOrders] = useState<DeliveryOrder[] | null>(null);
  const [summary, setSummary] = useState<DriverSummary | null>(null);
  const [sessionState, setSessionState] = useState<'upcoming' | 'open' | 'closed' | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<OrderFilter>('to_deliver');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmStart, setConfirmStart] = useState(false);
  const [starting, setStarting] = useState(false);
  const loadSeq = useRef(0);

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    try {
      const scope = { area_id: areaId, meal_time: mealTime };
      const [list, sum, sessions] = await Promise.all([
        deliveryService.getSessionOrders({ ...scope, target_date: date }),
        deliveryService.getSummary(scope).catch(() => null),
        menuApi.getMyDeliverySessions().catch(() => null),
      ]);
      if (seq !== loadSeq.current) return; // a newer load won
      setOrders(list);
      setSummary(sum);
      const session = sessions?.find((s) => s.id === sessionId);
      if (session) setSessionState(session.state);
      setError(null);
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setError(e);
    }
  }, [areaId, mealTime, date, sessionId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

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

  const shown = useMemo(() => overlayQueue(orders ?? [], queue), [orders, queue]);
  const dupes = useMemo(() => duplicateNameKeys(orders ?? []), [orders]);
  const sections = useMemo(() => {
    const visible = shown.filter((o) => {
      const group = statusGroup(o.status);
      if (group === 'cancelled') return false;
      if (filter !== 'all' && group !== filter) return false;
      return matchesStop(o, query);
    });
    return groupByAddress(visible).map((g) => ({
      key: g.address ?? '',
      title: t('stops.group', { address: g.address ?? t('stops.noAddress'), count: g.orders.length }),
      data: g.orders as ShownOrder[],
    }));
  }, [shown, filter, query, t]);

  const toggle = useCallback((id: string) => setExpandedId((cur) => (cur === id ? null : id)), []);
  const onDismiss = useCallback((ids: string[]) => { ids.forEach((id) => dismiss(id)); }, []);

  const handlers: StopsHandlers = { onDelivered: noop, onDeliveredPaid: noop, onDeliveredNotPaid: noop, onFailed: noop, onMore: noop };

  const start = async () => {
    setStarting(true);
    try {
      const result = await deliveryService.startDelivery({ area_id: areaId, meal_time: mealTime });
      setConfirmStart(false);
      Alert.alert(t('stops.started'), result.message);
      await load();
    } catch (e) {
      setConfirmStart(false);
      Alert.alert(t('error.update'), ErrorUtils.getErrorMessage(e));
    } finally {
      setStarting(false);
    }
  };

  const canStart = sessionState === 'closed';
  const showStart = orders ? needsStart(orders) : false;

  const tile = (value: string, label: string) => (
    <View style={{ flex: 1, backgroundColor: color.surface, borderRadius: radius.md, paddingHorizontal: space.md, paddingVertical: space.sm }}>
      <AppText variant="title" weight="bold" style={{ fontVariant: ['tabular-nums'] }} numberOfLines={1} adjustsFontSizeToFit>{value}</AppText>
      <AppText variant="caption" tone="muted" numberOfLines={1}>{label}</AppText>
    </View>
  );

  const header = (
    <View style={{ gap: space.md, paddingBottom: space.sm }}>
      {summary ? (
        <View style={{ gap: space.sm }}>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {tile(t('stops.ordersParcels', { orders: summary.to_deliver.orders, parcels: summary.to_deliver.parcels }), t('stops.toDeliver'))}
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            {tile(String(summary.delivered.orders), t('stops.delivered'))}
            {tile(t('common.amount', { amount: formatAmount(summary.collected.amount) }), t('stops.collected'))}
            {tile(String(summary.unpaid.orders), t('stops.unpaid'))}
          </View>
        </View>
      ) : null}
      {showStart ? (
        <View style={{ gap: space.xs }}>
          <AppButton title={t('stops.start')} icon="bicycle" size="lg" disabled={!canStart} onPress={() => setConfirmStart(true)} />
          {!canStart ? <AppText variant="caption" tone="muted" style={{ textAlign: 'center' }}>{t('stops.startAfterClose')}</AppText> : null}
        </View>
      ) : null}
      <SearchField value={query} onChangeText={setQuery} placeholder={t('common.searchPlaceholder')} />
      <View testID="filter-row" style={{ flexDirection: 'row', gap: space.sm }}>
        {FILTERS.map((f) => {
          const selected = filter === f;
          return (
            <Pressable
              key={f}
              onPress={() => setFilter(f)}
              accessibilityRole="button"
              accessibilityLabel={t(`stops.filter.${f}`)}
              accessibilityState={{ selected }}
              style={{
                minHeight: touch.min - space.sm,
                flexGrow: f === 'to_deliver' ? 1.4 : 1,
                paddingHorizontal: space.sm,
                borderRadius: radius.pill,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: selected ? color.ink : color.surface,
                borderWidth: 1,
                borderColor: selected ? color.ink : color.border,
              }}
            >
              <AppText variant="caption" weight="bold" tone={selected ? 'onInk' : 'ink'} numberOfLines={1}>{t(`stops.filter.${f}`)}</AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  let empty: React.ReactNode = null;
  if (!orders && !error) {
    empty = (
      <View testID="stops-loading" style={{ gap: space.md }}>
        <Skeleton height={88} />
        <Skeleton height={88} />
        <Skeleton height={88} />
      </View>
    );
  } else if (!orders && error) {
    empty = (
      <EmptyState
        tone="error"
        icon="cloud-offline-outline"
        title={t('stops.loadError')}
        message={t(isOffline(error) ? 'common.offline' : 'common.serverError')}
        actionLabel={t('common.tryAgain')}
        onAction={load}
      />
    );
  } else {
    empty = <EmptyState icon="file-tray-outline" title={t('stops.empty')} />;
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: color.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm }}>
        <IconButton icon="chevron-back" label={t('common.back')} onPress={() => router.back()} />
        <View style={{ flex: 1 }}>
          <AppText variant="h1" weight="bold" numberOfLines={1} accessibilityRole="header">{params.area}</AppText>
          <AppText tone="muted">{t(`meal.${mealTime}`)}</AppText>
        </View>
      </View>
      <SectionList
        testID="stops-list"
        sections={sections}
        keyExtractor={(o) => o.order_id}
        renderItem={({ item }) => (
          <StopCard
            order={item}
            expanded={expandedId === item.order_id}
            onToggle={toggle}
            showPhoneDigits={dupes.has(nameKey(item.customer_name))}
            hostel={isHostelStop(item, orders ?? [])}
            handover={settings.handover}
            onDismiss={onDismiss}
            {...handlers}
          />
        )}
        renderSectionHeader={({ section }) => (
          <View style={{ backgroundColor: color.bg, paddingVertical: space.sm }}>
            <AppText weight="bold" accessibilityRole="header">{section.title}</AppText>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
        stickySectionHeadersEnabled={false}
        ListHeaderComponent={header}
        ListEmptyComponent={<View>{empty}</View>}
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: space.xl }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.brandStrong} colors={[color.brandStrong]} />}
      />
      <Sheet visible={confirmStart} onClose={() => setConfirmStart(false)} testID="start-sheet">
        <AppText variant="title" weight="bold">{t('stops.startTitle')}</AppText>
        <AppText>{t('stops.startMessage', { area: params.area })}</AppText>
        <AppButton title={t('stops.startConfirm')} size="lg" loading={starting} onPress={start} />
        <AppButton title={t('common.back')} variant="secondary" onPress={() => setConfirmStart(false)} />
      </Sheet>
    </SafeAreaView>
  );
}
