import { Injectable, inject } from '@angular/core';
import { ApiService } from 'shared-core';

export type ApiKeyStatus = 'ACTIVE' | 'REVOKED';
export interface ApiKeySummary { id: string; prefix: string; lastFour: string; status: ApiKeyStatus; createdAt: string; }
export interface CreatedApiKey { id: string; apiKey: string; createdAt: string; }

@Injectable({ providedIn: 'root' })
export class ApiKeysApi {
  private readonly api = inject(ApiService);
  list() { return this.api.get<ApiKeySummary[]>('/api/v1/merchant/api-keys'); }
  create() { return this.api.post<CreatedApiKey>('/api/v1/merchant/api-keys', {}); }
  revoke(id: string) { return this.api.delete<void>('/api/v1/merchant/api-keys/' + id); }
}
