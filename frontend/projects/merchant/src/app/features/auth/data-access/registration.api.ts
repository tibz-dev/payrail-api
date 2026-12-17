import { Injectable, inject } from '@angular/core';
import { ApiService } from 'shared-core';
export interface RegisterRequest { businessName: string; contactName: string; email: string; password: string; }
export interface RegisterResponse { merchantId: string; email: string; createdAt: string; }
@Injectable({ providedIn: 'root' })
export class RegistrationApi {
  private readonly api = inject(ApiService);
  register(request: RegisterRequest) {
    return this.api.post<RegisterResponse>('/api/v1/auth/register', request);
  }
}
