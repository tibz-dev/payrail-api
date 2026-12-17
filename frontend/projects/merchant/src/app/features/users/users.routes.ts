import { Routes } from '@angular/router';
import { permissionGuard } from 'shared-core';
export const USER_ROUTES:Routes=[
 {path:'',canActivate:[permissionGuard('team.read')],loadComponent:()=>import('./features/user-list/user-list').then(m=>m.UserList)},
 {path:'invite',canActivate:[permissionGuard('team.read'),permissionGuard('team.manage'),permissionGuard('roles.read'),permissionGuard('merchant.manage')],loadComponent:()=>import('./features/user-invitation/user-invitation').then(m=>m.UserInvitation)},
 {path:':id/restrictions',canActivate:[permissionGuard('team.read'),permissionGuard('audit.read')],loadComponent:()=>import('./features/user-restrictions/user-restrictions').then(m=>m.UserRestrictions)},
 {path:':id',canActivate:[permissionGuard('team.read')],loadComponent:()=>import('./features/user-details/user-details').then(m=>m.UserDetailsPage)}
];
