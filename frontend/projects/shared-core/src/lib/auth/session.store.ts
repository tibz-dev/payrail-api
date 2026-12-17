import { Injectable, signal } from '@angular/core';
import { AuthResponse, UserProfile } from './auth.models';

@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly credentials = signal<AuthResponse | null>(null);
  private readonly currentProfile = signal<UserProfile | null>(null);
  readonly profile = this.currentProfile.asReadonly();

  token(): string | null {
    const session = this.credentials();
    return session && Date.parse(session.expiresAt) > Date.now() ? session.token : null;
  }
  begin(session: AuthResponse): void {
    this.clear();
    this.credentials.set(session);
  }
  setProfile(profile: UserProfile): void { this.currentProfile.set(profile); }
  clear(): void {
    this.credentials.set(null);
    this.currentProfile.set(null);
  }
  hasPermission(permission: string): boolean {
    return !!this.token() && !!this.profile()?.permissions.includes(permission);
  }
}
