import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { describe, it, expect, vi } from 'vitest';
import { Register } from './register';
import { RegistrationApi } from '../data-access/registration.api';

describe('Register', () => {
  async function setup() {
    const register = vi.fn().mockReturnValue(of({ merchantId: 'test', email: 'test@example.com', createdAt: '2026-01-01T00:00:00Z' }));
    await TestBed.configureTestingModule({
      imports: [Register],
      providers: [provideRouter([]), { provide: RegistrationApi, useValue: { register } }],
    }).compileComponents();
    const component = TestBed.createComponent(Register).componentInstance;
    return { component, register };
  }
  it('rejects invalid form', async () => {
    const { component, register } = await setup();
    component.submit();
    expect(register).not.toHaveBeenCalled();
  });
  it('submits valid registration and clears password', async () => {
    const { component, register } = await setup();
    component.form.setValue({ businessName: 'Test workspace', contactName: 'Test User', email: 'test@example.com', password: 'example-test-password' });
    component.submit();
    expect(register).toHaveBeenCalledOnce();
    expect(component.complete()).toBe(true);
    expect(component.form.controls.password.value).toBe('');
    component.submit();
    expect(register).toHaveBeenCalledOnce();
  });
  it('handles registration errors', async () => {
    const { component, register } = await setup();
    register.mockReturnValue(throwError(() => new Error('test')));
    component.form.setValue({ businessName: 'Test workspace', contactName: 'Test User', email: 'test@example.com', password: 'example-test-password' });
    component.submit();
    expect(component.error()).not.toBe('');
    expect(component.busy()).toBe(false);
    expect(component.complete()).toBe(false);
  });
});
