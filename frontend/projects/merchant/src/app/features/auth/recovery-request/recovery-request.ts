import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatCardModule } from '@angular/material/card';
import { RecoveryApi } from '../data-access/recovery.api';
@Component({
  selector: 'payrail-recovery-request',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatFormFieldModule, MatInputModule, MatCardModule],
  templateUrl: './recovery-request.html',
  styleUrl: './recovery-request.scss',
})
export class RecoveryRequest {
  private readonly api = inject(RecoveryApi);
  private readonly destroyRef = inject(DestroyRef);
  readonly activation = inject(ActivatedRoute).snapshot.data['activation'] === true;
  readonly email = inject(FormBuilder).nonNullable.control('', [Validators.required, Validators.email, Validators.maxLength(255)]);
  readonly busy = signal(false);
  readonly complete = signal(false);
  readonly error = signal(false);
  submit(): void {
    if (this.busy() || this.complete() || this.email.invalid) { this.email.markAsTouched(); return; }
    this.busy.set(true); this.error.set(false);
    this.api.request(this.email.value, this.activation).pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.busy.set(false))).subscribe({
      next: () => this.complete.set(true),
      error: () => this.error.set(true),
    });
  }
}
