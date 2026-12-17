import { Injectable, inject } from '@angular/core';
import { ApiService, CountedPage, PageQuery, offsetParams } from 'shared-core';
import { PaymentStatus } from './payments.models';
export interface PaymentEvent { id: string; fromStatus: PaymentStatus | null; toStatus: PaymentStatus; createdAt: string; }
@Injectable({ providedIn:'root' })
export class PaymentHistoryApi {
  private readonly api = inject(ApiService);
  list(id:string, query:PageQuery) { return this.api.get<CountedPage<PaymentEvent>>('/api/v1/payments/'+id+'/events',offsetParams(query)); }
}
