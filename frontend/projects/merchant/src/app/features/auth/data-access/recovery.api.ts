import { Injectable, inject } from '@angular/core';
import { ApiService } from 'shared-core';
@Injectable({ providedIn: 'root' })
export class RecoveryApi {
  private readonly api = inject(ApiService);
  request(email: string, activation: boolean) {
    return this.api.post<void>(activation ? '/api/v1/auth/resend-activation' : '/api/v1/auth/forgot-password', { email });
  }
  verifyEmail(token: string) {
    return this.api.post<void>('/api/v1/auth/verify-email', { token });
  }
  complete(token: string, newPassword: string, activation: boolean) {
    return this.api.post<void>(activation ? '/api/v1/auth/activate' : '/api/v1/auth/reset-password', { token, newPassword });
  }
}
