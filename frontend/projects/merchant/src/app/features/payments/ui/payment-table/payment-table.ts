import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { PaymentItem } from '../../data-access/payments.models';
import { PaymentAmount } from '../payment-amount/payment-amount';
import { PaymentStatusBadge } from '../payment-status/payment-status';
@Component({selector:'payrail-payment-table',imports:[DatePipe,RouterLink,MatTableModule,PaymentAmount,PaymentStatusBadge],templateUrl:'./payment-table.html',styleUrl:'./payment-table.scss'})
export class PaymentTable {
  readonly items = input.required<PaymentItem[]>();
  readonly columns = ['reference','amount','status','created'];
}
