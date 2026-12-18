import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { waitingCount } from '@/services/delivery/actionQueue';
import { loadUnpaid } from '@/services/delivery/unpaid';
import { useActionQueue } from './useActionQueue';

/** The Unpaid tab's badge: unpaid orders minus payments waiting on the phone. Reloads on start, on foreground and after sends. */
export function useUnpaidCount(): number {
  const queue = useActionQueue();
  const waiting = waitingCount(queue);
  const [ids, setIds] = useState<string[]>([]);
  const seq = useRef(0);

  useEffect(() => {
    const load = () => {
      const mine = ++seq.current;
      loadUnpaid()
        .then(({ orders }) => { if (mine === seq.current) setIds(orders.map((o) => o.order_id)); })
        .catch(() => undefined); // a badge never shows an error; the screen does
    };
    load();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') load(); });
    return () => sub.remove();
  }, [waiting]);

  const paidHere = new Set(queue.filter((i) => i.state === 'waiting' && i.action.kind === 'paid').map((i) => i.orderId));
  return ids.filter((id) => !paidHere.has(id)).length;
}
