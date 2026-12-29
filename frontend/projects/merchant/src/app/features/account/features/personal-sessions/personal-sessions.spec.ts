import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionStore } from 'shared-core';
import { DialogService, NotificationService } from 'shared-ui';
import { PersonalSecurityApi } from '../../data-access/personal-security.api';
import { PersonalSessions } from './personal-sessions';

describe('PersonalSessions', () => {
  afterEach(()=>TestBed.resetTestingModule());
  async function setup(sessionId: string|null, confirmed:boolean) {
    const revokeAll=vi.fn().mockReturnValue(of({affected:1}));
    const confirm=vi.fn().mockReturnValue(of(confirmed));
    const clear=vi.fn();
    await TestBed.configureTestingModule({imports:[PersonalSessions],providers:[
      provideRouter([]),
      {provide:PersonalSecurityApi,useValue:{current:()=>of({sessionId}),sessions:()=>of({items:[],total:0}),revokeAll}},
      {provide:SessionStore,useValue:{clear}},
      {provide:DialogService,useValue:{confirm}},
      {provide:NotificationService,useValue:{success:vi.fn(),error:vi.fn()}},
    ]}).compileComponents();
    const navigate=vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);
    return {component:TestBed.createComponent(PersonalSessions).componentInstance,revokeAll,confirm,clear,navigate};
  }
  it('does not allow revocation without a tracked current session',async()=>{
    const {component,confirm,revokeAll}=await setup(null,true);
    component.revokeAll();
    expect(confirm).not.toHaveBeenCalled();
    expect(revokeAll).not.toHaveBeenCalled();
  });
  it('does not revoke when confirmation is cancelled',async()=>{
    const {component,revokeAll,clear}=await setup('fixture-session',false);
    component.revokeAll();
    expect(revokeAll).not.toHaveBeenCalled();
    expect(clear).not.toHaveBeenCalled();
    expect(component.busy()).toBe(false);
  });
  it('signs out after confirmed revocation',async()=>{
    const {component,revokeAll,clear,navigate}=await setup('fixture-session',true);
    component.revokeAll();
    expect(revokeAll).toHaveBeenCalledOnce();
    expect(clear).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith(['/login'],{replaceUrl:true});
  });
});
