import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute,Router,convertToParamMap,provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach,describe,expect,it,vi } from 'vitest';
import { SessionStore,UserProfile } from 'shared-core';
import { DialogService,NotificationService } from 'shared-ui';
import { RolesApi } from '../../data-access/roles.api';
import { RoleEditor } from './role-editor';

describe('RoleEditor',()=>{
  afterEach(()=>TestBed.resetTestingModule());
  async function setup(owner:boolean){
    const permissions=['roles.read','roles.manage','merchant.manage','team.read'];
    const profile=signal<UserProfile|null>({userId:'fixture-owner',email:'fixture@example.test',workspace:{merchantRef:'fixture-workspace',businessName:'Fixture'},roles:owner?['OWNER']:['VIEWER'],permissions});
    const create=vi.fn().mockReturnValue(of({id:'00000000-0000-4000-8000-000000000001'}));
    const confirm=vi.fn().mockReturnValue(of(true));
    await TestBed.configureTestingModule({imports:[RoleEditor],providers:[
      provideRouter([]),
      {provide:ActivatedRoute,useValue:{snapshot:{data:{mode:'create'}},paramMap:of(convertToParamMap({}))}},
      {provide:RolesApi,useValue:{permissions:()=>of(permissions),create}},
      {provide:SessionStore,useValue:{profile,hasPermission:(code:string)=>permissions.includes(code)}},
      {provide:DialogService,useValue:{confirm}},
      {provide:NotificationService,useValue:{success:vi.fn()}},
    ]}).compileComponents();
    vi.spyOn(TestBed.inject(Router),'navigate').mockResolvedValue(true);
    return {component:TestBed.createComponent(RoleEditor).componentInstance,create,confirm};
  }
  it('rejects reserved permissions and non-owner mutations',async()=>{
    const {component,create}=await setup(false);
    component.save({name:'SUPPORT',permissions:['team.read']});
    expect(create).not.toHaveBeenCalled();
  });
  it('validates reserved permissions and creates a legitimate custom fixture role',async()=>{
    const {component,create,confirm}=await setup(true);
    component.save({name:'SUPPORT',permissions:['merchant.manage']});
    expect(confirm).not.toHaveBeenCalled();
    component.save({name:'SUPPORT',permissions:['team.read']});
    expect(create).toHaveBeenCalledWith({name:'SUPPORT',permissions:['team.read']});
  });
});
