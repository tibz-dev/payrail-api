import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationDialog, ConfirmationOptions, ConfirmationResult } from '../dialogs/confirmation-dialog/confirmation-dialog';

@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly dialog = inject(MatDialog);
  confirm(options: ConfirmationOptions) {
    return this.dialog.open<ConfirmationDialog, ConfirmationOptions, ConfirmationResult>(ConfirmationDialog, {
      data: options,
      width: '440px',
      maxWidth: 'calc(100vw - 32px)',
      autoFocus: 'first-tabbable',
    }).afterClosed();
  }
}
