import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly snackBar = inject(MatSnackBar);
  success(message: string): void { this.show(message, 'success'); }
  error(message: string): void { this.show(message, 'error'); }
  warning(message: string): void { this.show(message, 'warning'); }
  info(message: string): void { this.show(message, 'info'); }
  private show(message: string, kind: 'success' | 'error' | 'warning' | 'info'): void {
    this.snackBar.open(message, 'Dismiss', {
      panelClass: ['payrail-notification', 'payrail-notification-' + kind],
      duration: kind === 'error' ? undefined : 5000,
      politeness: kind === 'error' ? 'assertive' : 'polite',
    });
  }
}
