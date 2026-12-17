import { Injectable, inject } from '@angular/core';
import { ApiService, CountedPage, offsetParams } from 'shared-core';
import { PaymentItem, PaymentDetails, PaymentQuery } from './payments.models';
@Injectable({ providedIn: 'root' })
export class PaymentsApi {
  private readonly api = inject(ApiService);
  list(query: PaymentQuery) {
    let params = offsetParams(query).set('search', query.search).set('sort', query.sort);
    if (query.status) params = params.set('status', query.status);
    return this.api.get<CountedPage<PaymentItem>>('/api/v1/payments', params);
  }
  details(id: string) { return this.api.get<PaymentDetails>('/api/v1/payments/' + id); }
}
