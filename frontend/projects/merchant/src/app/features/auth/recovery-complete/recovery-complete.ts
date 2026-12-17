import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Location } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { RecoveryApi } from '../data-access/recovery.api';
import { payrailPassword } from '../data-access/password.validator';
@Component({
  selector: 'payrail-recovery-complete',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatInputModule, MatCardModule],
  templateUrl: './recovery-complete.html',
  styleUrl: './recovery-complete.scss',
})
export class RecoveryComplete {
  private readonly api = inject(RecoveryApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  readonly activation = this.route.snapshot.data['activation'] === true;
  private token = new URLSearchParams(this.route.snapshot.fragment ?? '').get('token') ?? '';
  readonly validLink = /^[A-Za-z0-9_-]{43}$/.test(this.token);
  readonly password = inject(FormBuilder).nonNullable.control('', payrailPassword);
  readonly busy = signal(false);
  readonly complete = signal(false);
  readonly error = signal(false);
  constructor() {
    inject(Location).replaceState(this.activation ? '/activate' : '/reset-password');
  }
  submit(): void {
    if (!this.validLink || this.complete() || this.busy() || this.password.invalid) { this.password.markAsTouched(); return; }
    this.busy.set(true); this.error.set(false);
    this.api.complete(this.token, this.password.value, this.activation).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => { this.busy.set(false); this.password.reset(); })).subscribe({
      next: () => { this.token = ''; this.complete.set(true); },
      error: () => this.error.set(true),
    });
  }
}
