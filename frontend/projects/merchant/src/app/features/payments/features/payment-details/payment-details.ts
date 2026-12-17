import { PaymentHistory } from '../payment-history/payment-history';
import { PaymentAmount } from '../../ui/payment-amount/payment-amount';
import { PaymentStatusBadge } from '../../ui/payment-status/payment-status';
import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { FeedbackState } from 'shared-ui';
import { PaymentDetailsStore } from '../../data-access/payment-details.store';
@Component({ selector: 'payrail-payment-details', imports: [PaymentHistory, PaymentAmount, PaymentStatusBadge, DatePipe, RouterLink, FeedbackState], providers: [PaymentDetailsStore], templateUrl: './payment-details.html', styleUrl: './payment-details.scss' })
export class PaymentDetailsPage {
  private readonly store = inject(PaymentDetailsStore);
  readonly state = toSignal(inject(ActivatedRoute).paramMap.pipe(switchMap(params => this.store.load(params.get('id') ?? ''))), { initialValue: { item: null, loading: true, error: false } });
}
