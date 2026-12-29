import { Component, computed, input } from '@angular/core';
import { DeliveryStatus as Status } from '../../data-access/webhooks.api';

export const DELIVERY_LABELS: Record<Status,string> = {PENDING:'Pending',IN_FLIGHT:'In progress',DELIVERED:'Delivered',DEAD_LETTER:'Dead letter'};
@Component({selector:'payrail-delivery-status',templateUrl:'./delivery-status.html',styleUrl:'./delivery-status.scss'})
export class DeliveryStatus {
  readonly status = input.required<Status>();
  readonly label = computed(()=>DELIVERY_LABELS[this.status()]);
}
