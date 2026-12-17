import { Routes } from '@angular/router';
import { permissionGuard } from 'shared-core';
export const DEVICE_ROUTES:Routes=[
 {path:'',canActivate:[permissionGuard('merchant.manage')],loadComponent:()=>import('./features/device-list/device-list').then(m=>m.DeviceList)},
 {path:':id/sessions/:sessionId',canActivate:[permissionGuard('merchant.manage')],loadComponent:()=>import('./features/session-details/session-details').then(m=>m.SessionDetails)},
 {path:':id/sessions',canActivate:[permissionGuard('merchant.manage')],loadComponent:()=>import('./features/device-sessions/device-sessions').then(m=>m.DeviceSessions)},
 {path:':id',canActivate:[permissionGuard('merchant.manage')],loadComponent:()=>import('./features/device-details/device-details').then(m=>m.DeviceDetails)}
];
