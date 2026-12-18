import type { StringKey } from '@/i18n/translate';

/** One-tap style: how long a handover waits on the phone before it is sent (spec P4). */
export const UNDO_MS = 5000;

/** The Undo bar disappears this long before the send starts (the send timer fires at UNDO_MS + 100). */
export const UNDO_GRACE_MS = 400;

/** Preset failure reasons (spec P5). `sent` stays English so the customer's push is in the customer app's language. */
export const PRESET_REASONS: { key: StringKey; sent: string }[] = [
  { key: 'fail.reason.notThere', sent: 'Customer not there' },
  { key: 'fail.reason.noAnswer', sent: 'Phone not answered' },
  { key: 'fail.reason.wrongAddress', sent: 'Wrong address' },
  { key: 'fail.reason.refused', sent: 'Refused the order' },
];

export const MAX_REASON = 500;
