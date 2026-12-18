import { useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, RefreshControl, SectionList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ConfirmBody } from '@/components/handover/ConfirmSheet';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Chip } from '@/components/ui/Chip';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchField } from '@/components/ui/SearchField';
import { Sheet } from '@/components/ui/Sheet';
import { Skeleton } from '@/components/ui/Skeleton';
import { useActionQueue } from '@/hooks/useActionQueue';
import { DeliveryOrder, ErrorUtils, deliveryService, locationService, menuApi } from '@/services';
import { dismiss } from '@/services/delivery/actionQueue';
import { queueAction } from '@/services/delivery/handover';
import { colomboToday, formatAmount, groupByDate } from '@/services/delivery/orderView';
import { ShownOrder, chipFor, matchesStop, overlayQueue, shortRef } from '@/services/delivery/stopView';
import { useT } from '@/services/settings/SettingsContext';
import { color, radius, shadow, space, status } from '@/theme';

const isOffline = (e: any) => e?.status === 0 && e?.code === 'NETWORK_ERROR';

/** Every unpaid order in every area the driver holds today, by day (spec §6.4). */
export default function PendingPaymentsScreen() {
  const t = useT();
  const queue = useActionQueue();
  const [orders, setOrders] = useState<DeliveryOrder[] | null>(null);
  const [areaNames, setAreaNames] = useState<Map<number, string>>(new Map());
  const [error, setError] = useState<unknown>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [confirmFor, setConfirmFor] = useState<ShownOrder | null>(null);
  const loadSeq = useRef(0);

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    try {
      const [sessions, areas] = await Promise.all([menuApi.getMyDeliverySessions(), locationService.getAreas()]);
      const areaIds = [...new Set(sessions.flatMap((s) => s.mine))];
      const lists = await Promise.all(areaIds.map((id) => deliveryService.getUnpaidOrders(id)));
      if (seq !== loadSeq.current) return; // a newer load won
      setAreaNames(new Map(areas.map((a) => [Number(a.area_id), a.area_name])));
      setOrders(lists.flat());
      setError(null);
    } catch (e) {
      if (seq !== loadSeq.current) return;
      setError(e);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const refresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  // A payment waiting to be sent already counts as paid on this phone; a refused one stays, with its message.
  const shown = useMemo(
    () => overlayQueue(orders ?? [], queue).filter((o) => !(o.queue === 'waiting' && o.payment_status === 'paid')),
    [orders, queue],
  );
  const visible = useMemo(() => shown.filter((o) => matchesStop(o, query)), [shown, query]);
  const today = colomboToday();
  const sections = useMemo(
    () => groupByDate(visible, today).map((g) => ({
      key: g.date ?? 'undated',
      title: t('unpaid.group', {
        label: g.date === null ? t('unpaid.undated') : g.date === today ? t('unpaid.today') : g.date,
        count: g.orders.length,
        amount: t('common.amount', { amount: formatAmount(g.amount) }),
      }),
      data: g.orders as ShownOrder[],
    })),
    [visible, today, t],
  );
  const outstanding = shown.reduce((n, o) => n + o.total_price, 0);

  const markPaid = (o: ShownOrder) => {
    setConfirmFor(null);
    queueAction(o.order_id, { kind: 'paid' }).catch((e) => Alert.alert(t('error.update'), ErrorUtils.getErrorMessage(e)));
  };
  const amountOf = (o: DeliveryOrder) => t('common.amount', { amount: formatAmount(o.total_price) });

  const renderItem = ({ item: o }: { item: ShownOrder }) => {
    const chip = chipFor(o);
    return (
      <View testID={`unpaid-${o.order_id}`} style={{ backgroundColor: color.surface, borderRadius: radius.lg, padding: space.md, gap: space.sm, ...shadow.card }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
          <View style={{ flex: 1, gap: space.xs }}>
            <AppText variant="title" weight="bold">{o.customer_name}</AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm }}>
              <AppText variant="micro" weight="bold" style={{ backgroundColor: color.field, borderRadius: radius.sm, paddingHorizontal: space.sm, overflow: 'hidden', letterSpacing: 1 }}>
                {shortRef(o.order_id)}
              </AppText>
              <Chip label={t(`status.${chip}`)} tone={chip} />
            </View>
            <AppText tone="muted">{areaNames.get(o.area_id) ?? String(o.area_id)}</AppText>
            {o.meal_time ? <AppText variant="caption" tone="muted">{t(`meal.${o.meal_time}`)}</AppText> : null}
          </View>
          <AppText variant="title" weight="bold" style={{ fontVariant: ['tabular-nums'] }}>{amountOf(o)}</AppText>
        </View>
        {o.queue === 'refused' ? (
          <View style={{ backgroundColor: status.failed.bg, borderRadius: radius.md, padding: space.sm, gap: space.sm }}>
            <AppText variant="caption" weight="bold" style={{ color: status.failed.fg }}>{t('queue.cardRefused', { message: o.queueError ?? '' })}</AppText>
            <AppButton title={t('common.dismiss')} variant="outline" onPress={() => o.queueIds.forEach((id) => dismiss(id))} />
          </View>
        ) : (
          <AppButton title={t('more.markPaid')} icon="cash-outline" onPress={() => setConfirmFor(o)} />
        )}
      </View>
    );
  };

  let empty: React.ReactNode;
  if (!orders && !error) {
    empty = (
      <View style={{ gap: space.md }}>
        <Skeleton height={140} />
        <Skeleton height={140} />
      </View>
    );
  } else if (!orders && error) {
    empty = (
      <EmptyState
        tone="error"
        icon="cloud-offline-outline"
        title={t('unpaid.loadError')}
        message={t(isOffline(error) ? 'common.offline' : 'common.serverError')}
        actionLabel={t('common.tryAgain')}
        onAction={load}
      />
    );
  } else {
    empty = <EmptyState icon="checkmark-done-outline" title={t('unpaid.empty')} />;
  }

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: color.bg }}>
      <SectionList
        sections={sections}
        keyExtractor={(o) => o.order_id}
        renderItem={renderItem}
        renderSectionHeader={({ section }) => (
          <View style={{ backgroundColor: color.bg, paddingVertical: space.sm }}>
            <AppText weight="bold" accessibilityRole="header" style={{ fontVariant: ['tabular-nums'] }}>{section.title}</AppText>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={{ height: space.sm }} />}
        ListHeaderComponent={
          <View style={{ gap: space.md, paddingBottom: space.sm }}>
            <AppText variant="h1" weight="bold" accessibilityRole="header">{t('unpaid.title')}</AppText>
            <SearchField value={query} onChangeText={setQuery} placeholder={t('common.searchPlaceholder')} />
          </View>
        }
        ListEmptyComponent={<View>{empty}</View>}
        contentContainerStyle={{ padding: space.md, paddingBottom: space.xl }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={color.brandStrong} colors={[color.brandStrong]} />}
      />
      {orders && shown.length > 0 ? (
        <View style={{ backgroundColor: color.surface, paddingHorizontal: space.md, paddingVertical: space.md, borderTopWidth: 1, borderTopColor: color.border }}>
          <AppText weight="bold" style={{ fontVariant: ['tabular-nums'] }}>
            {t('unpaid.outstanding', { count: shown.length, amount: t('common.amount', { amount: formatAmount(outstanding) }) })}
          </AppText>
        </View>
      ) : null}
      <Sheet visible={!!confirmFor} onClose={() => setConfirmFor(null)}>
        {confirmFor ? (
          <ConfirmBody
            title={t('confirm.paidTitle')}
            line={t('confirm.orderLine', { name: confirmFor.customer_name, ref: shortRef(confirmFor.order_id), amount: amountOf(confirmFor) })}
            confirmLabel={t('more.markPaid')}
            onConfirm={() => markPaid(confirmFor)}
            onBack={() => setConfirmFor(null)}
          />
        ) : null}
      </Sheet>
    </SafeAreaView>
  );
}
