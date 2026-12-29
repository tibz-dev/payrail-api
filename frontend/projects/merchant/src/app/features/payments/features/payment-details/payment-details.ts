import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { BehaviorSubject, combineLatest, switchMap } from 'rxjs';
import { FeedbackState, PageHeader } from 'shared-ui';
import { PaymentDetailsStore } from '../../data-access/payment-details.store';
import { PaymentHistory } from '../payment-history/payment-history';
import { PaymentAmount } from '../../ui/payment-amount/payment-amount';
import { PaymentStatusBadge } from '../../ui/payment-status/payment-status';

@Component({
  selector: 'payrail-payment-details',
  imports: [PaymentHistory, PaymentAmount, PaymentStatusBadge, DatePipe, RouterLink, FeedbackState, PageHeader, MatButtonModule, MatCardModule, MatIconModule],
  providers: [PaymentDetailsStore],
  templateUrl: './payment-details.html',
  styleUrl: './payment-details.scss',
})
export class PaymentDetailsPage {
  private readonly store = inject(PaymentDetailsStore);
  private readonly refreshes = new BehaviorSubject<void>(undefined);
  readonly state = toSignal(
    combineLatest([inject(ActivatedRoute).paramMap, this.refreshes]).pipe(
      switchMap(([params]) => this.store.load(params.get('id') ?? '')),
    ),
    { initialValue: { item: null, loading: true, error: false } },
  );
  retry(): void { this.refreshes.next(); }
}
