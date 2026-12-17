import { Routes } from '@angular/router';
import { permissionGuard } from 'shared-core';
export const USER_ROUTES:Routes=[
 {path:'',canActivate:[permissionGuard('team.read')],loadComponent:()=>import('./features/user-list/user-list').then(m=>m.UserList)},
 {path:':id',canActivate:[permissionGuard('team.read')],loadComponent:()=>import('./features/user-details/user-details').then(m=>m.UserDetailsPage)}
];
