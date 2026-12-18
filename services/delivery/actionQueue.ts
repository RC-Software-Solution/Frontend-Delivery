export type QueuedAction = { kind: 'delivered' } | { kind: 'failed'; reason: string } | { kind: 'paid' } | { kind: 'unpaid' };

export interface QueueItem {
  id: string;
  orderId: string;
  action: QueuedAction;
  createdAt: number;
  sendAfter: number;
  state: 'waiting' | 'refused';
  error?: string;
  /** v2 A2: the Delivered item this payment item depends on */
  dependsOn?: string;
}
