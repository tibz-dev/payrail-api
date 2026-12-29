import { Component, inject, DestroyRef } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormControl } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { PageEvent } from '@angular/material/paginator';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Paginator, FeedbackState, PageHeader } from 'shared-ui';
import { PAGE_SIZES, PageSize } from 'shared-core';
import { PaymentsStore } from '../../data-access/payments.store';
import { PAYMENT_STATUSES, PaymentStatus, PaymentQuery } from '../../data-access/payments.models';
import { readPaymentQuery } from '../../data-access/payment-query';
import { PaymentFilters } from '../../ui/payment-filters/payment-filters';
import { PaymentTable } from '../../ui/payment-table/payment-table';

@Component({
  selector: 'payrail-payment-list',
  imports: [DecimalPipe, MatButtonModule, MatCardModule, MatIconModule, PaymentFilters, PaymentTable, Paginator, FeedbackState, PageHeader],
  providers: [PaymentsStore],
  templateUrl: './payment-list.html',
  styleUrl: './payment-list.scss',
})
export class PaymentList {
  readonly store = inject(PaymentsStore);
  readonly search = new FormControl('', { nonNullable: true });
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  constructor() {
    const destroy = inject(DestroyRef);
    this.route.queryParamMap.pipe(takeUntilDestroyed(destroy)).subscribe(params =>
      this.store.update({ ...readPaymentQuery(params), search: this.search.value }));
    this.search.valueChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(destroy)).subscribe(search => {
      this.store.update({ search, pageIndex: 0 });
      this.navigate({ pageIndex: 0 });
    });
  }

  private navigate(patch: Partial<PaymentQuery>): void {
    const q = { ...this.store.query(), ...patch };
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { page: q.pageIndex, size: q.pageSize, status: q.status || null, sort: q.sort },
      replaceUrl: true,
    });
  }

  filter(value: string): void {
    if (!value || PAYMENT_STATUSES.includes(value as PaymentStatus)) this.navigate({ status: value as PaymentStatus | '', pageIndex: 0 });
  }

  sort(value: string): void {
    if (value === 'newest' || value === 'oldest') this.navigate({ sort: value, pageIndex: 0 });
  }

  clearFilters(): void {
    this.search.setValue('');
    this.store.update({ search: '', status: '', sort: 'newest', pageIndex: 0 });
    this.navigate({ status: '', sort: 'newest', pageIndex: 0 });
  }

  paginate(event: PageEvent): void {
    if (PAGE_SIZES.includes(event.pageSize as PageSize)) {
      this.navigate({ pageSize: event.pageSize as PageSize, pageIndex: event.pageSize === this.store.query().pageSize ? event.pageIndex : 0 });
    }
  }
}
