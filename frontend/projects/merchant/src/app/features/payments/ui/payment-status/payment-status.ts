import { Component, input } from '@angular/core';
import { PaymentStatus } from '../../data-access/payments.models';
@Component({ selector: 'payrail-payment-status', templateUrl: './payment-status.html', styleUrl: './payment-status.scss' })
export class PaymentStatusBadge { readonly status = input.required<PaymentStatus>(); }
