import { signal } from '@angular/core';
import { describe,expect,it } from 'vitest';
import { UserProfile } from 'shared-core';
import { canManageRoles,editablePermissions,isCustomRole,validRoleRequest } from './role-policy';

describe('Workspace role policy',()=>{
  const catalog=['team.read','roles.read','roles.manage','merchant.manage'];
  it('requires an owner with the complete manage permission set',()=>{
    const profile=signal<UserProfile|null>({userId:'fixture-user',email:'fixture@example.test',workspace:{merchantRef:'fixture-workspace',businessName:'Fixture'},roles:['OWNER'],permissions:catalog});
    const session={profile,hasPermission:(code:string)=>!!profile()?.permissions.includes(code)};
    expect(canManageRoles(session)).toBe(true);
    profile.update(p=>p&&({...p,roles:['CUSTOM_ADMIN']}));
    expect(canManageRoles(session)).toBe(false);
    profile.update(p=>p&&({...p,roles:['OWNER'],permissions:['roles.read']}));
    expect(canManageRoles(session)).toBe(false);
  });
  it('keeps system and owner roles protected',()=>{
    expect(isCustomRole({id:'system',name:'VIEWER',system_role:true})).toBe(false);
    expect(isCustomRole({id:'owner',name:'OWNER',system_role:false})).toBe(false);
    expect(isCustomRole({id:'custom',name:'SUPPORT',system_role:false})).toBe(true);
  });
  it('accepts only unique available permissions and valid role names',()=>{
    expect(editablePermissions(catalog)).not.toContain('merchant.manage');
    expect(validRoleRequest({name:'SUPPORT_AGENT',permissions:['team.read']},catalog)).toBe(true);
    for(const request of [
      {name:'support',permissions:['team.read']},
      {name:'OWNER',permissions:['team.read']},
      {name:'SUPPORT',permissions:[]},
      {name:'SUPPORT',permissions:['merchant.manage']},
      {name:'SUPPORT',permissions:['unknown.read']},
      {name:'SUPPORT',permissions:['team.read','team.read']},
    ])expect(validRoleRequest(request,catalog)).toBe(false);
  });
});
