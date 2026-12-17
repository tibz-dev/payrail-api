import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';

export interface ConfirmationOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  requireReason?: boolean;
}
export interface ConfirmationResult { reason?: string; }

@Component({
  selector: 'payrail-confirmation-dialog',
  imports: [MatDialogModule, MatButtonModule, MatFormFieldModule, MatInputModule, ReactiveFormsModule],
  templateUrl: './confirmation-dialog.html',
  styleUrl: './confirmation-dialog.scss',
})
export class ConfirmationDialog {
  readonly data = inject<ConfirmationOptions>(MAT_DIALOG_DATA);
  private readonly ref = inject<MatDialogRef<ConfirmationDialog, ConfirmationResult>>(MatDialogRef);
  readonly reason = new FormControl('', { nonNullable: true, validators: [Validators.maxLength(500)] });
  confirm(): void {
    const reason = this.reason.value.trim();
    if (this.data.requireReason && (!reason || this.reason.invalid)) return;
    this.ref.close(this.data.requireReason ? { reason } : {});
  }
}
