import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { RegistrationApi } from '../data-access/registration.api';

@Component({
  selector: 'payrail-register',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, MatCardModule, MatFormFieldModule, MatInputModule],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private readonly api = inject(RegistrationApi);
  private readonly destroyRef = inject(DestroyRef);
  readonly busy = signal(false);
  readonly complete = signal(false);
  readonly error = signal('');
  readonly form = inject(FormBuilder).nonNullable.group({
    businessName: ['', Validators.required],
    contactName: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(12), c => new TextEncoder().encode(c.value).length > 72 || !c.value.trim() ? { passwordLength: true } : null]],
  });
  submit(): void {
    if (this.busy() || this.complete() || this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.busy.set(true);
    this.error.set('');
    this.api.register(this.form.getRawValue()).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => { this.busy.set(false); this.form.controls.password.reset(); }),
    ).subscribe({
      next: () => this.complete.set(true),
      error: () => this.error.set('Registration could not be completed. Please check your details or try again later.'),
    });
  }
}
