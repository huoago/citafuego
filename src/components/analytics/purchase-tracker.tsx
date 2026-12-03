'use client';

import { useEffect } from 'react';
import { trackEvent } from '@/lib/analytics/client';

export function PurchaseTracker({ transactionId }: { transactionId: string }) {
  useEffect(() => {
    if (!transactionId) return;
    const key = `cf_purchase_tracked:${transactionId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, '1');
      sessionStorage.removeItem('cf_boost_idempotency');
    } catch { /* no storage */ }
    trackEvent('purchase', {
      transaction_id: transactionId,
      value: 1.99,
      currency: 'USD',
      items: 1,
      item_name: 'BOOST_7D',
    });
    trackEvent('boost_activated', { product: 'BOOST_7D' });
  }, [transactionId]);
  return null;
}
