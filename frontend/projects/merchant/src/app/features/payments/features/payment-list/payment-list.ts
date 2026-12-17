import { PaymentAmount } from '../../ui/payment-amount/payment-amount';
import { PaymentStatusBadge } from '../../ui/payment-status/payment-status';
import { Component, inject, DestroyRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Paginator, FeedbackState } from 'shared-ui';
import { PAGE_SIZES, PageSize } from 'shared-core';
import { PaymentsStore } from '../../data-access/payments.store';
import { PAYMENT_STATUSES, PaymentStatus } from '../../data-access/payments.models';
@Component({ selector: 'payrail-payment-list', imports: [PaymentAmount, PaymentStatusBadge, DatePipe, ReactiveFormsModule, RouterLink, MatTableModule, MatButtonModule, Paginator, FeedbackState], providers: [PaymentsStore], templateUrl: './payment-list.html', styleUrl: './payment-list.scss' })
export class PaymentList {
  readonly store = inject(PaymentsStore);
  readonly search = new FormControl('', { nonNullable: true });
  readonly statuses = PAYMENT_STATUSES;
  readonly columns = ['reference','amount','status','created'];
  constructor() { this.search.valueChanges.pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(inject(DestroyRef))).subscribe(search => this.store.update({ search, pageIndex: 0 })); }
  filter(value: string) { if (!value || PAYMENT_STATUSES.includes(value as PaymentStatus)) this.store.update({ status: value as PaymentStatus | '', pageIndex: 0 }); }
  sort(value: string) { if (value === 'newest' || value === 'oldest') this.store.update({ sort: value, pageIndex: 0 }); }
  paginate(event: PageEvent) { if (PAGE_SIZES.includes(event.pageSize as PageSize)) this.store.update({ pageSize: event.pageSize as PageSize, pageIndex: event.pageSize === this.store.query().pageSize ? event.pageIndex : 0 }); }
}
