import React, { useState } from 'react';
import { AppButton } from '@/components/ui/AppButton';
import { AppText } from '@/components/ui/AppText';
import { Sheet } from '@/components/ui/Sheet';
import { MoreAction } from '@/services/delivery/stopView';
import { useT } from '@/services/settings/SettingsContext';
import { ConfirmBody } from './ConfirmSheet';

/**
 * Secondary actions for one order: payment corrections and "not paid" before delivery (spec §6.5).
 * The confirmation is a second step inside the same sheet (two modals at once misbehave on iOS).
 * The parent gives it a `key` per order, so every opening starts at the menu.
 */
export function MoreSheet({ visible, orderRef, line, actions, onChoose, onBack }: {
  visible: boolean; orderRef: string; line: string; actions: MoreAction[]; onChoose: (a: MoreAction) => void; onBack: () => void;
}) {
  const t = useT();
  const [confirm, setConfirm] = useState<MoreAction | null>(null);
  const label = (a: MoreAction) => t(a === 'mark_paid' ? 'more.markPaid' : 'more.markUnpaid');

  return (
    <Sheet visible={visible} onClose={onBack} testID="more-sheet">
      {confirm ? (
        <ConfirmBody
          title={t(confirm === 'mark_paid' ? 'confirm.paidTitle' : 'confirm.unpaidTitle')}
          line={line}
          confirmLabel={label(confirm)}
          onConfirm={() => onChoose(confirm)}
          onBack={() => setConfirm(null)}
        />
      ) : (
        <>
          <AppText variant="title" weight="bold">{t('more.title', { ref: orderRef })}</AppText>
          <AppText tone="muted">{line}</AppText>
          {actions.map((a) => (
            <AppButton key={a} title={label(a)} variant="secondary" icon={a === 'mark_paid' ? 'cash-outline' : 'close-circle-outline'} onPress={() => setConfirm(a)} />
          ))}
          <AppButton title={t('common.back')} variant="outline" onPress={onBack} />
        </>
      )}
    </Sheet>
  );
}
