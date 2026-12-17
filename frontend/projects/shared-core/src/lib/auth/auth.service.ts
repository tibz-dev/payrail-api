import { Injectable, inject } from '@angular/core';
import { catchError, switchMap, tap, throwError } from 'rxjs';
import { ApiService } from '../api/api.service';
import { AuthResponse, LoginRequest, UserProfile } from './auth.models';
import { SessionStore } from './session.store';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly session = inject(SessionStore);
  login(request: LoginRequest) {
    this.session.clear();
    return this.api.post<AuthResponse>('/api/v1/auth/login', request).pipe(
      tap(response => this.session.begin(response)),
      switchMap(() => this.api.get<UserProfile>('/api/v1/users/me')),
      tap(profile => this.session.setProfile(profile)),
      catchError(error => {
        this.session.clear();
        return throwError(() => error);
      }),
    );
  }
  logoutLocally(): void { this.session.clear(); }
}
