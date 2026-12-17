import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { describe, it, expect, vi } from 'vitest';
import { ConfirmationDialog } from './confirmation-dialog';

describe('ConfirmationDialog', () => {
  async function setup(requireReason: boolean) {
    const close = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ConfirmationDialog],
      providers: [
        { provide: MAT_DIALOG_DATA, useValue: { title: 'Confirm', message: 'Continue?', requireReason } },
        { provide: MatDialogRef, useValue: { close } },
      ],
    }).compileComponents();
    return { component: TestBed.createComponent(ConfirmationDialog).componentInstance, close };
  }
  it('rejects whitespace-only reasons', async () => {
    const { component, close } = await setup(true);
    component.reason.setValue('   ');
    component.confirm();
    expect(close).not.toHaveBeenCalled();
  });
  it('returns a trimmed reason', async () => {
    const { component, close } = await setup(true);
    component.reason.setValue(' test reason ');
    component.confirm();
    expect(close).toHaveBeenCalledWith({ reason: 'test reason' });
  });
  it('rejects reasons exceeding 500 characters', async () => {
    const { component, close } = await setup(true);
    component.reason.setValue('a'.repeat(501));
    component.confirm();
    expect(close).not.toHaveBeenCalled();
  });
  it('confirms without a reason when optional', async () => {
    const { component, close } = await setup(false);
    component.confirm();
    expect(close).toHaveBeenCalledWith({});
  });
});
