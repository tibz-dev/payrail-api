import { Injectable, inject, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, catchError, map, of, switchMap, tap } from 'rxjs';
import { DEFAULT_PAGE, CountedPage } from 'shared-core';
import { PaymentsApi } from './payments.api';
import { PaymentItem, PaymentQuery } from './payments.models';
@Injectable()
export class PaymentsStore {
  private readonly api = inject(PaymentsApi);
  private readonly querySubject = new BehaviorSubject<PaymentQuery>({ ...DEFAULT_PAGE, search: '', status: '', sort: 'newest' });
  readonly query = signal(this.querySubject.value);
  readonly page = signal<CountedPage<PaymentItem>>({ items: [], total: 0 });
  readonly loading = signal(true);
  readonly error = signal(false);
  constructor() {
    this.querySubject.pipe(
      tap(query => { this.query.set(query); this.loading.set(true); this.error.set(false); }),
      switchMap(query => this.api.list(query).pipe(map(page => ({ page, failed: false })), catchError(() => of({ page: { items: [], total: 0 }, failed: true })))),
      takeUntilDestroyed(inject(DestroyRef)),
    ).subscribe(result => { this.page.set(result.page); this.error.set(result.failed); this.loading.set(false); });
  }
  update(patch: Partial<PaymentQuery>) {
    const current = this.querySubject.value;
    const next = { ...current, ...patch };
    if (next.pageIndex === current.pageIndex && next.pageSize === current.pageSize &&
        next.search === current.search && next.status === current.status && next.sort === current.sort) return;
    this.querySubject.next(next);
  }
  retry() { this.querySubject.next(this.querySubject.value); }
}
