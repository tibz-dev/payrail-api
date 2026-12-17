import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { Location } from '@angular/common';
import { of, throwError } from 'rxjs';
import { describe, it, expect, vi } from 'vitest';
import { RecoveryComplete } from './recovery-complete';
import { RecoveryApi } from '../data-access/recovery.api';
describe('RecoveryComplete', () => {
  async function setup(fragment: string, activation = false) {
    const complete = vi.fn().mockReturnValue(of(undefined));
    const replaceState = vi.fn();
    await TestBed.configureTestingModule({
      imports: [RecoveryComplete],
      providers: [provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { fragment, data: { activation } } } },
        { provide: Location, useValue: { replaceState } },
        { provide: RecoveryApi, useValue: { complete } }],
    }).compileComponents();
    return { component: TestBed.createComponent(RecoveryComplete).componentInstance, complete, replaceState };
  }
  it('rejects invalid links without calling API', async () => {
    const { component, complete } = await setup('token=invalid');
    component.password.setValue('example-test-password');
    component.submit();
    expect(complete).not.toHaveBeenCalled();
  });
  it('removes fragment and completes activation once', async () => {
    const token = 'a'.repeat(43);
    const { component, complete, replaceState } = await setup('token=' + token, true);
    expect(replaceState).toHaveBeenCalledWith('/activate');
    component.password.setValue('example-test-password');
    component.submit();
    expect(complete).toHaveBeenCalledWith(token, 'example-test-password', true);
    expect(component.complete()).toBe(true);
    expect(component.password.value).toBe('');
    component.submit();
    expect(complete).toHaveBeenCalledOnce();
  });
  it('clears password and loading on failure', async () => {
    const { component, complete } = await setup('token=' + 'a'.repeat(43));
    complete.mockReturnValue(throwError(() => new Error('test')));
    component.password.setValue('example-test-password');
    component.submit();
    expect(component.error()).toBe(true);
    expect(component.busy()).toBe(false);
    expect(component.password.value).toBe('');
  });
});
