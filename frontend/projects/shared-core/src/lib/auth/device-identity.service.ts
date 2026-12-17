import { Injectable } from '@angular/core';
@Injectable({ providedIn: 'root' })
export class DeviceIdentityService {
  private identifier?: string;
  getIdentifier(): string {
    if (this.identifier) return this.identifier;
    const key = 'payrail.browser-device';
    try {
      const saved = localStorage.getItem(key);
      if (saved && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(saved)) {
        return this.identifier = saved;
      }
    } catch { /* Storage may be unavailable. */ }
    this.identifier = crypto.randomUUID();
    try { localStorage.setItem(key, this.identifier); } catch { /* Use memory for this visit. */ }
    return this.identifier;
  }
}
