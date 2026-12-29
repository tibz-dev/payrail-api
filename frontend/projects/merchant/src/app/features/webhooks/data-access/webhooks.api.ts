import { Injectable, inject } from '@angular/core';
import { ApiService } from 'shared-core';

export const DELIVERY_STATUSES = ['PENDING','IN_FLIGHT','DELIVERED','DEAD_LETTER'] as const;
export type DeliveryStatus = typeof DELIVERY_STATUSES[number];
export interface WebhookDelivery {
  id: string; event_id: string; event_type: string; status: DeliveryStatus;
  attempt_count: number; replay_count: number; next_attempt_at: string | null; created_at: string;
}
export interface DeliveryAttempt { attempt_number: number; http_status: number | null; outcome: 'DELIVERED' | 'FAILED'; attempted_at: string; }

@Injectable({providedIn:'root'})
export class WebhooksApi {
  private readonly api = inject(ApiService);
  list() { return this.api.get<WebhookDelivery[]>('/api/v1/merchant/webhooks/deliveries'); }
  attempts(id: string) { return this.api.get<DeliveryAttempt[]>('/api/v1/merchant/webhooks/deliveries/' + id + '/attempts'); }
  replay(id: string) { return this.api.post<void>('/api/v1/merchant/webhooks/deliveries/' + id + '/replay', {}); }
}
