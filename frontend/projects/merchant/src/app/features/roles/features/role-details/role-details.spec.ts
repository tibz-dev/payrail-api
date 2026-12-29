import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute,Router,convertToParamMap,provideRouter } from '@angular/router';
import { of,throwError } from 'rxjs';
import { afterEach,describe,expect,it,vi } from 'vitest';
import { ApiError,SessionStore,UserProfile } from 'shared-core';
import { DialogService,NotificationService } from 'shared-ui';
import { RolesApi,RoleDetail } from '../../data-access/roles.api';
import { RoleDetails } from './role-details';
const id='00000000-0000-4000-8000-000000000001';
describe('RoleDetails',()=>{
  afterEach(()=>TestBed.resetTestingModule());
  async function setup(system:boolean,owner:boolean,confirmed:boolean){
    const permissions=['roles.read','roles.manage','merchant.manage'];
    const profile=signal<UserProfile|null>({userId:'fixture-owner',email:'fixture@example.test',workspace:{merchantRef:'fixture-workspace',businessName:'Fixture'},roles:owner?['OWNER']:['VIEWER'],permissions});
    const role:RoleDetail={id,name:system?'VIEWER':'SUPPORT',system_role:system,permissions:['team.read']};
    const remove=vi.fn().mockReturnValue(of(undefined)),confirm=vi.fn().mockReturnValue(of(confirmed));
    await TestBed.configureTestingModule({imports:[RoleDetails],providers:[
      provideRouter([]),
      {provide:ActivatedRoute,useValue:{paramMap:of(convertToParamMap({id}))}},
      {provide:RolesApi,useValue:{detail:()=>of(role),remove}},
      {provide:SessionStore,useValue:{profile,hasPermission:(code:string)=>permissions.includes(code)}},
      {provide:DialogService,useValue:{confirm}},
      {provide:NotificationService,useValue:{success:vi.fn(),error:vi.fn()}},
    ]}).compileComponents();
    const navigate=vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);
    return {component:TestBed.createComponent(RoleDetails).componentInstance,remove,confirm,navigate};
  }
  it('blocks system role deletion',async()=>{const {component,remove,confirm}=await setup(true,true,true);component.remove();expect(confirm).not.toHaveBeenCalled();expect(remove).not.toHaveBeenCalled();});
  it('blocks non-owner deletion',async()=>{const {component,remove}=await setup(false,false,true);component.remove();expect(remove).not.toHaveBeenCalled();});
  it('requires confirmation',async()=>{const {component,remove}=await setup(false,true,false);component.remove();expect(remove).not.toHaveBeenCalled();});
  it('reports assignment or invitation conflicts without leaving the page',async()=>{
    const {component,remove,navigate}=await setup(false,true,true);
    remove.mockReturnValue(throwError(()=>new ApiError(409,'VALIDATION_ERROR',null)));
    component.remove();
    expect(component.error()).toContain('invitation history');
    expect(navigate).not.toHaveBeenCalled();
    expect(component.busy()).toBe(false);
  });
});
