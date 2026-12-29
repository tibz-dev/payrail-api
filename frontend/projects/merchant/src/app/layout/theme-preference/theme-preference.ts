import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal } from '@angular/core';

export type ThemeMode = 'system' | 'light' | 'dark';
const STORAGE_KEY = 'payrail.theme';
function validTheme(value: string | null): value is ThemeMode {
  return value === 'system' || value === 'light' || value === 'dark';
}
@Injectable({ providedIn: 'root' })
export class ThemePreference {
  private readonly document = inject(DOCUMENT);
  private readonly mode = signal<ThemeMode>('system');
  readonly preference = this.mode.asReadonly();
  constructor() {
    let stored: string | null = null;
    try { stored = this.document.defaultView?.localStorage.getItem(STORAGE_KEY) ?? null; } catch { /* Storage can be unavailable. */ }
    this.apply(validTheme(stored) ? stored : 'system');
  }
  set(mode: ThemeMode): void {
    if (!validTheme(mode)) return;
    this.apply(mode);
    try { this.document.defaultView?.localStorage.setItem(STORAGE_KEY, mode); } catch { /* The current theme still applies. */ }
  }
  private apply(mode: ThemeMode): void {
    this.mode.set(mode);
    if (mode === 'system') this.document.documentElement.removeAttribute('data-theme');
    else this.document.documentElement.setAttribute('data-theme', mode);
  }
}
