import { forkJoin, map, Observable } from 'rxjs';
import { PaymentsApi } from '../../payments/data-access/payments.api';
import { PaymentItem, PaymentQuery, PAYMENT_STATUSES, PaymentStatus } from '../../payments/data-access/payments.models';

export interface OverviewData {
  total: number;
  successful: number;
  pending: number;
  failed: number;
  recent: PaymentItem[];
}

export type OverviewState =
  | { kind: 'unavailable' | 'loading' | 'error' }
  | { kind: 'ready'; data: OverviewData; loadedAt: Date };

// Use the server's filtered totals, never the number of rows in a page.
export function loadOverview(api: Pick<PaymentsApi, 'list'>): Observable<OverviewData> {
  const query: PaymentQuery = { pageIndex: 0, pageSize: 10, search: '', sort: 'newest', status: '' };
  return forkJoin({
    all: api.list(query),
    successful: api.list({ ...query, status: 'SUCCESS' }),
    pending: api.list({ ...query, status: 'PENDING' }),
    failed: api.list({ ...query, status: 'FAILED' }),
  }).pipe(map(({ all, successful, pending, failed }) => ({
    total: all.total,
    successful: successful.total,
    pending: pending.total,
    failed: failed.total,
    recent: all.items,
  })));
}

const STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pending', PROCESSING: 'Processing', SUCCESS: 'Successful',
  FAILED: 'Failed', CANCELLED: 'Cancelled', EXPIRED: 'Expired',
};

export function recentBreakdown(items: readonly PaymentItem[]) {
  return PAYMENT_STATUSES.map(status => {
    const count = items.filter(item => item.status === status).length;
    return { status, label: STATUS_LABELS[status], count, percent: items.length ? count / items.length * 100 : 0 };
  });
}
