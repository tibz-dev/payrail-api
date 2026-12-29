import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { WebhookDelivery } from '../../data-access/webhooks.api';
import { DeliveryStatus } from '../delivery-status/delivery-status';

@Component({selector:'payrail-webhook-table',imports:[DatePipe,RouterLink,MatTableModule,DeliveryStatus],templateUrl:'./webhook-table.html',styleUrl:'./webhook-table.scss'})
export class WebhookTable {
  readonly items = input.required<WebhookDelivery[]>();
  readonly columns = ['event','status','attempts','created'];
}
