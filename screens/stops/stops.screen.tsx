import { useKeepAwake } from 'expo-keep-awake';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, RefreshControl, SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FailSheet } from '@/components/handover/FailSheet';
import { MoreSheet } from '@/components/handover/MoreSheet';
import { PaymentSheet } from '@/components/handover/PaymentSheet';
import { UndoBar } from '@/components/handover/UndoBar';
import { StopCard } from '@/components/stops/StopCard';
import { isHostelStop } from '@/components/stops/stopCardState';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { EmptyState } from '@/components/ui/EmptyState';
import { IconButton } from '@/components/ui/IconButton';
import { SearchField } from '@/components/ui/SearchField';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import { SuccessCheck } from '@/components/ui/SuccessCheck';
import { useActionQueue, useSentSinceLoad } from '@/hooks/useActionQueue';
import { DeliveryOrder, DriverSummary, ErrorUtils, MealTime, deliveryService, menuApi } from '@/services';
import { dismiss, undo, waitingCount } from '@/services/delivery/actionQueue';
import { UNDO_GRACE_MS, UNDO_MS } from '@/services/delivery/failReasons';
import { handOver, queueAction } from '@/services/delivery/handover';
import { sendNow } from '@/services/delivery/sendQueued';
import { pendingBar } from '@/services/delivery/pendingBar';
import { OrderFilter, formatAmount, needsStart, statusGroup } from '@/services/delivery/orderView';
import { MoreAction, ShownOrder, duplicateNameKeys, groupByAddress, matchesStop, moreActions, nameKey, overlayQueue, shortRef } from '@/services/delivery/stopView';
import { useSettings, useT } from '@/services/settings/SettingsContext';
import { color, radius, space, touch } from '@/theme';

const FILTERS: OrderFilter[] = ['to_deliver', 'delivered', 'failed', 'all'];
const isOffline = (e: any) => e?.status === 0 && e?.code === 'NETWORK_ERROR';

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
  const { sent, loaded } = useSentSinceLoad();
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
    const startedAt = Date.now();
    try {
      const scope = { area_id: areaId, meal_time: mealTime };
      const [list, sum, sessions] = await Promise.all([
        deliveryService.getSessionOrders({ ...scope, target_date: date }),
        deliveryService.getSummary(scope).catch(() => null),
        menuApi.getMyDeliverySessions().catch(() => null),
      ]);
      if (seq !== loadSeq.current) return; // a newer load won
      setOrders(list);
      loaded(startedAt);
      setSummary(sum);
      const session = sessions?.find((s) => s.id === sessionId);
      if (session) setSessionState(session.state);
      setError(null);
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setError(e);
    }
  }, [areaId, mealTime, date, sessionId, loaded]);

  // Spec §6.6: focusing Stops also sends anything waiting
  useFocusEffect(useCallback(() => { load(); sendNow(); }, [load]));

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

  const shown = useMemo(() => overlayQueue(orders ?? [], queue, sent), [orders, queue, sent]);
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
  const onDismiss = useCallback((ids: string[]) => { dismiss(ids); }, []);

  // Hand-over sheets: which order each one is open for
  const [paymentFor, setPaymentFor] = useState<ShownOrder | null>(null);
  const [failFor, setFailFor] = useState<ShownOrder | null>(null);
  const [moreFor, setMoreFor] = useState<ShownOrder | null>(null);

  const report = (e: unknown) => Alert.alert(t('error.update'), ErrorUtils.getErrorMessage(e));
  const [celebrate, setCelebrate] = useState(false);
  const done = () => { setExpandedId(null); setCelebrate(true); };
  const celebrated = useCallback(() => setCelebrate(false), []);

  const handlers = useMemo(() => ({
    onDelivered: (o: ShownOrder) => setPaymentFor(o),
    onDeliveredPaid: (o: ShownOrder) => { handOver(o.order_id, 'paid', UNDO_MS, { haptic: false }).then(done, report); },
    onDeliveredNotPaid: (o: ShownOrder) => { handOver(o.order_id, 'unpaid', UNDO_MS).then(done, report); },
    onFailed: (o: ShownOrder) => setFailFor(o),
    onMore: (o: ShownOrder) => setMoreFor(o),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [t]);

  const finishHandover = (o: ShownOrder, payment: 'paid' | 'unpaid' | null) => {
    setPaymentFor(null);
    handOver(o.order_id, payment).then(done, report);
  };
  const submitFail = (o: ShownOrder, reason: string) => {
    setFailFor(null);
    queueAction(o.order_id, { kind: 'failed', reason }).then(done, report);
  };
  const chooseMore = (o: ShownOrder, a: MoreAction) => {
    setMoreFor(null);
    queueAction(o.order_id, { kind: a === 'mark_paid' ? 'paid' : 'unpaid' }).catch(report);
  };
  const amountOf = (o: ShownOrder) => t('common.amount', { amount: formatAmount(o.total_price) });
  const lineOf = (o: ShownOrder) => t('confirm.orderLine', { name: o.customer_name, ref: shortRef(o.order_id), amount: amountOf(o) });

  // One-tap: the shared Undo bar ticks while any handover is inside its window
  const [now, setNow] = useState(() => Date.now());
  // `now` only ticks while something is inside its window; never judge a new item by an old clock
  // The bar goes 400 ms before the send starts, so Undo is never offered for an update already going out
  const bar = pendingBar(queue, Math.max(now, Date.now()), UNDO_GRACE_MS);
  const anyPending = queue.some((i) => i.state === 'waiting' && i.sendAfter > Date.now());
  useEffect(() => {
    if (!anyPending) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [anyPending, queue]);
  const lastOrder = shown.find((o) => o.order_id === bar.lastOrderId);
  const lastPayment = queue.find((i) => bar.lastIds.includes(i.id) && (i.action.kind === 'paid' || i.action.kind === 'unpaid'));
  const lastLine = lastOrder
    ? t('handover.undoBar', { name: lastOrder.customer_name, payment: t(lastPayment?.action.kind === 'paid' ? 'pay.paid' : 'pay.unpaid') })
    : t('handover.pending', { count: bar.count });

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
        stickySectionHeadersEnabled
        ListHeaderComponent={header}
        ListEmptyComponent={<View>{empty}</View>}
        contentContainerStyle={{ paddingHorizontal: space.md, paddingBottom: bar.count > 0 ? space.xl * 4 : space.xl }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.brandStrong} colors={[color.brandStrong]} />}
      />
      {celebrate ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' }}>
          <SuccessCheck onDone={celebrated} />
        </View>
      ) : null}
      {bar.count > 0 ? (
        <View style={{ position: 'absolute', left: space.md, right: space.md, bottom: space.lg }}>
          <UndoBar count={bar.count} secondsLeft={bar.secondsLeft} lastLine={lastLine} onUndo={() => { undo(bar.lastIds).then((ok) => { if (!ok) Alert.alert(t('handover.undoTooLate')); }); }} />
        </View>
      ) : null}
      <PaymentSheet
        visible={!!paymentFor}
        name={paymentFor?.customer_name ?? ''}
        orderRef={paymentFor ? shortRef(paymentFor.order_id) : ''}
        amount={paymentFor ? amountOf(paymentFor) : ''}
        alreadyPaid={paymentFor?.payment_status === 'paid'}
        onPaid={() => paymentFor && finishHandover(paymentFor, 'paid')}
        onNotPaid={() => paymentFor && finishHandover(paymentFor, 'unpaid')}
        onDelivered={() => paymentFor && finishHandover(paymentFor, null)}
        onBack={() => setPaymentFor(null)}
      />
      <FailSheet key={`fail-${failFor?.order_id ?? ''}`} visible={!!failFor} name={failFor?.customer_name ?? ''} onSubmit={(r) => failFor && submitFail(failFor, r)} onBack={() => setFailFor(null)} />
      <MoreSheet
        key={`more-${moreFor?.order_id ?? ''}`}
        visible={!!moreFor}
        orderRef={moreFor ? shortRef(moreFor.order_id) : ''}
        line={moreFor ? lineOf(moreFor) : ''}
        actions={moreFor ? moreActions(moreFor) : []}
        onChoose={(a) => moreFor && chooseMore(moreFor, a)}
        onBack={() => setMoreFor(null)}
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
