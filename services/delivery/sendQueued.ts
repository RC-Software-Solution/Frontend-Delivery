import { deliveryService } from '@/services';
import { QueueItem, flush } from './actionQueue';

export function sendQueued(item: QueueItem): Promise<unknown> {
  const a = item.action;
  if (a.kind === 'delivered') return deliveryService.markDelivered(item.orderId);
  if (a.kind === 'failed') return deliveryService.markFailed(item.orderId, a.reason);
  return deliveryService.setPayment(item.orderId, a.kind);
}

export const sendNow = () => flush(sendQueued);
