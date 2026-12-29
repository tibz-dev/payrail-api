import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { PaymentsStore } from './payments.store';
import { PaymentsApi } from './payments.api';
import { PaymentItem } from './payments.models';
import { CountedPage } from 'shared-core';
describe('PaymentsStore', () => {
  afterEach(() => TestBed.resetTestingModule());
  it('cancels stale requests and retains the server total', () => {
    const first = new Subject<CountedPage<PaymentItem>>();
    const second = new Subject<CountedPage<PaymentItem>>();
    const list = vi.fn().mockReturnValueOnce(first).mockReturnValueOnce(second);
    TestBed.configureTestingModule({providers:[PaymentsStore,{provide:PaymentsApi,useValue:{list}}]});
    const store = TestBed.inject(PaymentsStore);
    store.update({search:'order',pageIndex:0});
    expect(first.observed).toBe(false);
    second.next({items:[],total:42});
    expect(store.page().total).toBe(42);
    expect(store.loading()).toBe(false);
    expect(list.mock.calls[1][0].search).toBe('order');
  });
  it('does not reload identical filters but still supports explicit refresh', () => {
    const list = vi.fn().mockReturnValue(of({ items: [], total: 0 }));
    TestBed.configureTestingModule({ providers: [PaymentsStore, { provide: PaymentsApi, useValue: { list } }] });
    const store = TestBed.inject(PaymentsStore);
    store.update({ search: '', pageIndex: 0, status: '', sort: 'newest' });
    expect(list).toHaveBeenCalledTimes(1);
    store.update({ status: 'SUCCESS' });
    store.update({ status: 'SUCCESS' });
    expect(list).toHaveBeenCalledTimes(2);
    store.retry();
    expect(list).toHaveBeenCalledTimes(3);
  });
  it('recovers from a failed request on retry', () => {
    const list = vi.fn().mockReturnValueOnce(throwError(()=>new Error('failed'))).mockReturnValueOnce(of({items:[],total:0}));
    TestBed.configureTestingModule({providers:[PaymentsStore,{provide:PaymentsApi,useValue:{list}}]});
    const store = TestBed.inject(PaymentsStore);
    expect(store.error()).toBe(true);
    store.retry();
    expect(store.error()).toBe(false);
    expect(store.loading()).toBe(false);
  });
});
