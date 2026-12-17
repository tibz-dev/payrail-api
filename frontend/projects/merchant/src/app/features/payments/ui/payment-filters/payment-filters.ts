import { Component, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { PAYMENT_STATUSES, PaymentQuery } from '../../data-access/payments.models';
@Component({selector:'payrail-payment-filters',imports:[ReactiveFormsModule],templateUrl:'./payment-filters.html',styleUrl:'./payment-filters.scss'})
export class PaymentFilters {
  readonly search = input.required<FormControl<string>>();
  readonly query = input.required<PaymentQuery>();
  readonly statuses = PAYMENT_STATUSES;
  readonly statusChange = output<string>();
  readonly sortChange = output<string>();
}
