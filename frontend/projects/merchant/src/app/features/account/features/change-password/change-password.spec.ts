import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionStore } from 'shared-core';
import { NotificationService } from 'shared-ui';
import { AccountApi } from '../../data-access/account.api';
import { ChangePassword } from './change-password';

describe('ChangePassword', () => {
  afterEach(() => TestBed.resetTestingModule());
  async function setup() {
    const changePassword = vi.fn().mockReturnValue(of(undefined));
    const clear = vi.fn();
    await TestBed.configureTestingModule({imports:[ChangePassword],providers:[
      provideRouter([]),{provide:AccountApi,useValue:{changePassword}},
      {provide:SessionStore,useValue:{clear}},
      {provide:NotificationService,useValue:{success:vi.fn()}},
    ]}).compileComponents();
    const navigate = vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);
    return {component:TestBed.createComponent(ChangePassword).componentInstance,changePassword,clear,navigate};
  }
  it('rejects mismatched or unchanged passwords before calling the API', async () => {
    const {component,changePassword}=await setup();
    component.form.setValue({currentPassword:'fixture-password-one',newPassword:'fixture-password-two',confirmPassword:'fixture-password-three'});
    component.submit();
    expect(component.error()).toBe('New passwords must match.');
    component.form.setValue({currentPassword:'fixture-password-one',newPassword:'fixture-password-one',confirmPassword:'fixture-password-one'});
    component.submit();
    expect(component.error()).toBe('Choose a different password.');
    expect(changePassword).not.toHaveBeenCalled();
  });
  it('clears the form and signs out after a successful password change',async () => {
    const {component,changePassword,clear,navigate}=await setup();
    component.form.setValue({currentPassword:'fixture-password-one',newPassword:'fixture-password-two',confirmPassword:'fixture-password-two'});
    component.submit();
    expect(changePassword).toHaveBeenCalledWith('fixture-password-one','fixture-password-two');
    expect(component.form.getRawValue()).toEqual({currentPassword:'',newPassword:'',confirmPassword:''});
    expect(clear).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/login'],{replaceUrl:true});
    expect(component.busy()).toBe(false);
  });
  it('clears sensitive input but retains the session after an API failure',async () => {
    const {component,changePassword,clear}=await setup();
    changePassword.mockReturnValue(throwError(()=>new Error('fixture failure')));
    component.form.setValue({currentPassword:'fixture-password-one',newPassword:'fixture-password-two',confirmPassword:'fixture-password-two'});
    component.submit();
    expect(component.error()).toBeTruthy();
    expect(component.form.getRawValue()).toEqual({currentPassword:'',newPassword:'',confirmPassword:''});
    expect(clear).not.toHaveBeenCalled();
    expect(component.busy()).toBe(false);
  });
});
