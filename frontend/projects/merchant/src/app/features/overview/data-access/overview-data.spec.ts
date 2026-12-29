import { describe, expect, it, vi } from 'vitest';
import { firstValueFrom, of, throwError } from 'rxjs';
import { PaymentItem, PaymentQuery } from '../../payments/data-access/payments.models';
import { loadOverview, recentBreakdown } from './overview-data';

const item: PaymentItem = {
  paymentRef: 'sandbox_1', reference: 'test-order', amountMinor: 100, currency: 'ZAR',
  status: 'SUCCESS', createdAt: '2026-01-01T00:00:00Z',
};

describe('overview data', () => {
  it('uses server filtered totals instead of counting paginated rows', async () => {
    const list = vi.fn((q: PaymentQuery) => of({
      items: q.status ? [] : [item],
      total: q.status === 'SUCCESS' ? 56 : q.status === 'PENDING' ? 12 : q.status === 'FAILED' ? 4 : 110,
    }));
    expect(await firstValueFrom(loadOverview({ list }))).toEqual({
      total: 110, successful: 56, pending: 12, failed: 4, recent: [item],
    });
    expect(list.mock.calls.map(([q]) => q.status)).toEqual(['', 'SUCCESS', 'PENDING', 'FAILED']);
    expect(list.mock.calls.every(([q]) => q.pageIndex === 0 && q.pageSize === 10 && q.sort === 'newest')).toBe(true);
  });

  it('does not convert failed API calls into misleading zero counts', async () => {
    const list = vi.fn((q: PaymentQuery) => q.status === 'FAILED'
      ? throwError(() => new Error('Unavailable'))
      : of({ items: [], total: 0 }));
    await expect(firstValueFrom(loadOverview({ list }))).rejects.toThrow('Unavailable');
  });

  it('computes status shares from the recent sample and handles an empty sample', () => {
    const result = recentBreakdown([item, { ...item, status: 'FAILED' }]);
    expect(result.find(x => x.status === 'SUCCESS')).toMatchObject({ count: 1, percent: 50 });
    expect(result.find(x => x.status === 'FAILED')).toMatchObject({ count: 1, percent: 50 });
    expect(recentBreakdown([]).every(x => x.count === 0 && x.percent === 0)).toBe(true);
  });
});
