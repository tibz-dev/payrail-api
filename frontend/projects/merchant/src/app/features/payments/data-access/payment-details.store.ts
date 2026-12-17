import { Injectable, inject } from '@angular/core';
import { PaymentsApi } from './payments.api';
import { catchError, map, of, startWith } from 'rxjs';
@Injectable()
export class PaymentDetailsStore {
  private readonly api = inject(PaymentsApi);
  load(id: string) {
    return this.api.details(id).pipe(map(item => ({ item, loading: false, error: false })), catchError(() => of({ item: null, loading: false, error: true })), startWith({ item: null, loading: true, error: false }));
  }
}
