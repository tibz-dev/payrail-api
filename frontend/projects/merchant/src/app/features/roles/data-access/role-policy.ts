import { SessionStore } from 'shared-core';
import { RoleRequest, RoleSummary } from './roles.api';

export const ROLE_NAME=/^[A-Z][A-Z0-9_]{1,79}$/;
export const ROLE_ID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function canManageRoles(session:Pick<SessionStore,'profile'|'hasPermission'>):boolean {
  return !!session.profile()?.roles.includes('OWNER')
    && ['roles.read','roles.manage','merchant.manage'].every(permission=>session.hasPermission(permission));
}
export function isCustomRole(role:RoleSummary):boolean {
  return !role.system_role && role.name!=='OWNER';
}
export function editablePermissions(catalog:readonly string[]):string[] {
  return [...new Set(catalog)].filter(code=>code!=='merchant.manage').sort();
}
export function validRoleRequest(request:RoleRequest,catalog:readonly string[]):boolean {
  const allowed=editablePermissions(catalog);
  return ROLE_NAME.test(request.name) && request.name!=='OWNER'
    && request.permissions.length>0 && new Set(request.permissions).size===request.permissions.length
    && request.permissions.every(code=>allowed.includes(code));
}
export function groupPermissions(codes:readonly string[]):{name:string;codes:string[]}[] {
  const groups=new Map<string,string[]>();
  for(const code of [...new Set(codes)].sort()){
    const name=code.split('.')[0];
    const list=groups.get(name)??[];
    list.push(code);groups.set(name,list);
  }
  return Array.from(groups,([name,codes])=>({name:name.replaceAll('_',' '),codes}));
}
