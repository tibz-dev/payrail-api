import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UserTable } from './user-table';
import { UserItem } from '../../data-access/users.models';

const member = (userId: string, owner = false): UserItem => ({
  userId, email: userId + '@example.test', owner, status: 'ACTIVE', restricted: false, activationRequired: false,
});

describe('UserTable', () => {
  afterEach(() => TestBed.resetTestingModule());
  it('excludes owners and the current user from bulk selection and ignores changes while busy', async () => {
    await TestBed.configureTestingModule({ imports: [UserTable], providers: [provideRouter([])] }).compileComponents();
    const fixture = TestBed.createComponent(UserTable);
    fixture.componentRef.setInput('items', [member('owner', true), member('self'), member('eligible')]);
    fixture.componentRef.setInput('currentUser', 'self');
    fixture.componentRef.setInput('selectable', true);
    fixture.detectChanges();
    const table = fixture.componentInstance;
    const selection = vi.fn();
    table.selectionChange.subscribe(selection);
    expect(table.eligibleIds()).toEqual(['eligible']);
    table.toggle('owner', true);
    table.toggle('self', true);
    expect(selection).not.toHaveBeenCalled();
    table.toggleAll(true);
    expect(selection).toHaveBeenCalledWith(['eligible']);
    fixture.componentRef.setInput('busy', true);
    table.toggleAll(false);
    table.toggle('eligible', true);
    expect(selection).toHaveBeenCalledTimes(1);
  });
});
