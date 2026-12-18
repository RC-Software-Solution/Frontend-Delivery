import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import Animated, { FadeOutLeft, useReducedMotion } from 'react-native-reanimated';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { Chip } from '@/components/ui/Chip';
import { IconButton } from '@/components/ui/IconButton';
import { SlideToConfirm } from '@/components/ui/SlideToConfirm';
import { formatAmount, parcelsOf } from '@/services/delivery/orderView';
import { ShownOrder, canHandOver, chipFor, moreActions, phoneEnding, shortRef } from '@/services/delivery/stopView';
import type { HandoverStyle } from '@/services/settings/settings';
import { useT } from '@/services/settings/SettingsContext';
import { color, radius, shadow, space, status } from '@/theme';

export interface StopCardProps {
  order: ShownOrder;
  expanded: boolean;
  onToggle: (id: string) => void;
  /** Another live order in this area has the same name: show the phone's last four digits */
  showPhoneDigits: boolean;
  /** Two or more orders share this address: the customers are at the gate, so no Call (v2 A5) */
  hostel: boolean;
  handover: HandoverStyle;
  /** Two-step style: opens the payment sheet */
  onDelivered: (o: ShownOrder) => void;
  /** One-tap style: queued with the Undo window */
  onDeliveredPaid: (o: ShownOrder) => void;
  onDeliveredNotPaid: (o: ShownOrder) => void;
  onFailed: (o: ShownOrder) => void;
  onMore: (o: ShownOrder) => void;
  onDismiss: (ids: string[]) => void;
}

const callNumber = (phone: string) => Linking.openURL(`tel:${phone.replace(/[^\d+]/g, '')}`).catch(() => undefined);

/** One order at a stop. Collapsed it is one glance; tap to see the address and the secondary actions (v2 D3). */
function StopCardView({
  order: o, expanded, onToggle, showPhoneDigits, hostel, handover, onDelivered, onDeliveredPaid, onDeliveredNotPaid, onFailed, onMore, onDismiss,
}: StopCardProps) {
  const t = useT();
  const reduce = useReducedMotion();
  const chip = chipFor(o);
  const ref = shortRef(o.order_id);
  const digits = showPhoneDigits ? phoneEnding(o.customer_phone) : null;
  const live = !o.queue; // nothing waiting or refused for this order
  const handOver = live && canHandOver(o);
  const more = live && moreActions(o).length > 0;
  const call = !!o.customer_phone && !hostel;
  const amount = t('common.amount', { amount: formatAmount(o.total_price) });
  const items = o.items.map((i) => `${i.food_name} × ${i.quantity}`).join(', ');
  const parcels = parcelsOf(o);
  const payChip = o.payment_status === 'paid' ? 'paid' : o.payment_status === 'unpaid' ? 'unpaid' : null;

  return (
    // A handed-over card slides out of "To deliver" (opacity and transform only, v2 D5)
    <Animated.View
      testID={`stop-${o.order_id}`}
      exiting={reduce ? undefined : FadeOutLeft.duration(250)}
      style={{ backgroundColor: color.surface, borderRadius: radius.lg, overflow: 'hidden', flexDirection: 'row', ...shadow.card }}
    >
      <View style={{ width: 6, backgroundColor: status[chip].fg }} />
      <View style={{ flex: 1, padding: space.md, gap: space.sm }}>
        <Pressable
          testID={`toggle-${o.order_id}`}
          onPress={() => onToggle(o.order_id)}
          accessibilityRole="button"
          accessibilityLabel={`${o.customer_name}, ${ref}, ${t(`status.${chip}`)}, ${amount}`}
          accessibilityState={{ expanded }}
          style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}
        >
          <Avatar name={o.customer_name} />
          {/* The name is how the driver finds the order (spec C4): it gets the full width, up to two lines */}
          <View style={{ flex: 1, gap: space.xs }}>
            <AppText variant="title" weight="bold" numberOfLines={expanded ? undefined : 2}>{o.customer_name}</AppText>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
              <AppText variant="micro" weight="bold" style={{ backgroundColor: color.field, borderRadius: radius.sm, paddingHorizontal: space.sm, overflow: 'hidden', letterSpacing: 1 }}>
                {ref}
              </AppText>
              <AppText weight="bold" numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }}>{amount}</AppText>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm }}>
              <Chip label={t(`status.${chip}`)} tone={chip} />
              {payChip && chip !== 'waiting' && chip !== 'on_the_way' ? <Chip label={t(payChip === 'paid' ? 'pay.paid' : 'pay.unpaid')} tone={payChip} /> : null}
              {digits ? <AppText weight="bold">{t('stops.phoneEnding', { digits })}</AppText> : null}
            </View>
          </View>
          {handOver && handover === 'two_step' ? (
            <IconButton icon="checkmark" variant="primary" label={t('stops.delivered')} onPress={() => onDelivered(o)} />
          ) : null}
        </Pressable>

        {handOver && handover === 'one_tap' ? (
          <View testID="handover-row" style={{ gap: space.md }}>
            <SlideToConfirm label={t('handover.slidePaid')} onConfirm={() => onDeliveredPaid(o)} />
            <AppButton title={t('handover.deliveredNotPaid')} variant="secondary" size="lg" onPress={() => onDeliveredNotPaid(o)} />
          </View>
        ) : null}

        {o.queue === 'waiting' ? (
          <AppText variant="caption" weight="bold" style={{ color: status.waiting.fg }}>{t('queue.cardWaiting')}</AppText>
        ) : null}
        {o.queue === 'refused' ? (
          <View style={{ backgroundColor: status.failed.bg, borderRadius: radius.md, padding: space.sm, gap: space.sm }}>
            <AppText variant="caption" weight="bold" style={{ color: status.failed.fg }}>{t('queue.cardRefused', { message: o.queueError ?? '' })}</AppText>
            <AppButton title={t('common.dismiss')} variant="outline" onPress={() => onDismiss(o.queueIds)} />
          </View>
        ) : null}

        {expanded ? (
          <View style={{ gap: space.sm }}>
            <AppText tone="muted">{o.customer_address?.trim() || t('stops.noAddress')}</AppText>
            {items ? <AppText tone="muted">{`${items} · ${t('stops.parcels', { count: parcels })}`}</AppText> : null}
            {o.status === 'delivery_failed' && o.failure_reason ? <AppText tone="danger">{t('stops.reason', { reason: o.failure_reason })}</AppText> : null}
            {call || (handOver) || more ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                {call ? <IconButton icon="call" label={t('stops.call', { name: o.customer_name })} onPress={() => callNumber(o.customer_phone)} /> : null}
                {handOver ? (
                  <AppButton title={t('handover.failed')} variant="secondary" icon="close-circle-outline" onPress={() => onFailed(o)} style={{ flex: 1 }} />
                ) : (
                  <View style={{ flex: 1 }} />
                )}
                {more ? <IconButton icon="ellipsis-horizontal" label={t('stops.more')} onPress={() => onMore(o)} /> : null}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </Animated.View>
  );
}

export const StopCard = React.memo(StopCardView);
