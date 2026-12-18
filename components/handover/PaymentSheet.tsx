import React from 'react';
import { View } from 'react-native';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/ui/Sheet';
import { useT } from '@/services/settings/SettingsContext';
import { space, touch } from '@/theme';

export interface PaymentSheetProps {
  visible: boolean;
  name: string;
  orderRef: string;
  amount: string;
  /** The payment is already settled: only confirm the delivery */
  alreadyPaid: boolean;
  onPaid: () => void;
  onNotPaid: () => void;
  onDelivered: () => void;
  onBack: () => void;
}

/**
 * Two-step handover, step 2 (v2 D4). Paid and Not paid have the same size, weight and fill,
 * so recording money needs a deliberate choice, not a habit tap on the green button.
 */
export function PaymentSheet({ visible, name, orderRef, amount, alreadyPaid, onPaid, onNotPaid, onDelivered, onBack }: PaymentSheetProps) {
  const t = useT();
  return (
    <Sheet visible={visible} onClose={onBack} testID="paid-sheet">
      <AppText variant="title" weight="bold">
        {alreadyPaid ? t('handover.confirmDelivered', { name }) : t('handover.deliveredAskPaid', { name })}
      </AppText>
      <AppText tone="muted">{t('confirm.orderLine', { name, ref: orderRef, amount })}</AppText>
      {alreadyPaid ? (
        <AppButton title={t('handover.delivered')} icon="checkmark" size="lg" onPress={onDelivered} />
      ) : (
        <View testID="payment-row" style={{ flexDirection: 'row', gap: touch.gap }}>
          <AppButton title={t('pay.unpaid')} icon="close-circle-outline" variant="secondary" size="lg" onPress={onNotPaid} style={{ flex: 1, paddingHorizontal: space.sm }} />
          <AppButton title={t('pay.paid')} icon="cash-outline" variant="secondary" size="lg" onPress={onPaid} style={{ flex: 1, paddingHorizontal: space.sm }} />
        </View>
      )}
      <AppButton title={t('common.back')} variant="outline" onPress={onBack} />
    </Sheet>
  );
}
