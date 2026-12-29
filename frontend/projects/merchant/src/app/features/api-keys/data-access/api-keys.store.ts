import { Injectable, inject } from '@angular/core';
import { catchError, defer, map, of, startWith } from 'rxjs';
import { ApiKeysApi, ApiKeySummary } from './api-keys.api';

export interface ApiKeysState { items: ApiKeySummary[]; loading: boolean; error: boolean; }
@Injectable()
export class ApiKeysStore {
  private readonly api = inject(ApiKeysApi);
  load() {
    return defer(() => this.api.list()).pipe(
      map((items): ApiKeysState => ({ items, loading: false, error: false })),
      catchError(() => of<ApiKeysState>({ items: [], loading: false, error: true })),
      startWith<ApiKeysState>({ items: [], loading: true, error: false }),
    );
  }
}
