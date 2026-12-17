import { Injectable, inject } from '@angular/core';
import { defer, finalize, Subject, switchMap, takeUntil, tap } from 'rxjs';
import { ApiService } from '../api/api.service';
import { AuthResponse, LoginRequest, UserProfile } from './auth.models';
import { SessionStore } from './session.store';
import { DeviceIdentityService } from './device-identity.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly session = inject(SessionStore);
  private readonly device = inject(DeviceIdentityService);
  private readonly cancel = new Subject<void>();
  login(request: LoginRequest) {
    return defer(() => {
      this.cancel.next();
      this.session.clear();
      let complete = false;
      return defer(() => this.api.post<AuthResponse>('/api/v1/auth/login', {
        ...request,
        deviceIdentifier: this.device.getIdentifier(),
        deviceName: 'Web browser',
      })).pipe(
        tap(response => this.session.begin(response)),
        switchMap(() => this.api.get<UserProfile>('/api/v1/users/me')),
        tap(profile => { this.session.setProfile(profile); complete = true; }),
        takeUntil(this.cancel),
        finalize(() => { if (!complete) this.session.clear(); }),
      );
    });
  }
  logoutLocally(): void { this.cancel.next(); this.session.clear(); }
}
