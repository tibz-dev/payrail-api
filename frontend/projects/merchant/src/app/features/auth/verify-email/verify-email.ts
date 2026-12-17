import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { RecoveryApi } from '../data-access/recovery.api';

@Component({
  selector: 'payrail-verify-email',
  imports: [RouterLink, MatButtonModule, MatCardModule],
  templateUrl: './verify-email.html',
  styleUrl: './verify-email.scss',
})
export class VerifyEmail {
  private readonly api = inject(RecoveryApi);
  private readonly destroyRef = inject(DestroyRef);
  private token = new URLSearchParams(inject(ActivatedRoute).snapshot.fragment ?? '').get('token') ?? '';
  readonly validLink = /^[A-Za-z0-9_-]{43}$/.test(this.token);
  readonly busy = signal(false);
  readonly complete = signal(false);
  readonly error = signal(false);
  constructor() { inject(Location).replaceState('/verify-email'); }
  verify(): void {
    if (!this.validLink || this.busy() || this.complete()) return;
    this.busy.set(true);
    this.error.set(false);
    this.api.verifyEmail(this.token).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false))).subscribe({
      next: () => { this.token = ''; this.complete.set(true); },
      error: () => this.error.set(true),
    });
  }
}
