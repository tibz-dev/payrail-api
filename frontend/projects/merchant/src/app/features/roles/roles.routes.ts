import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { permissionGuard, SessionStore } from 'shared-core';
import { canManageRoles } from './data-access/role-policy';

const ownerRoleGuard:CanActivateFn=()=>canManageRoles(inject(SessionStore))?true:inject(Router).createUrlTree(['/forbidden']);
export const ROLE_ROUTES:Routes=[
  {path:'',pathMatch:'full',canActivate:[permissionGuard('roles.read')],loadComponent:()=>import('./features/role-list/role-list').then(m=>m.RoleList)},
  {path:'new',canActivate:[ownerRoleGuard],data:{mode:'create'},loadComponent:()=>import('./features/role-editor/role-editor').then(m=>m.RoleEditor)},
  {path:':id/edit',canActivate:[ownerRoleGuard],data:{mode:'edit'},loadComponent:()=>import('./features/role-editor/role-editor').then(m=>m.RoleEditor)},
  {path:':id',canActivate:[permissionGuard('roles.read')],loadComponent:()=>import('./features/role-details/role-details').then(m=>m.RoleDetails)},
];
