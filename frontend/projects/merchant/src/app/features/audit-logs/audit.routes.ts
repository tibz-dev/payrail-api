import { Routes } from '@angular/router';
import { permissionGuard } from 'shared-core';
export const AUDIT_ROUTES:Routes=[{path:'',pathMatch:'full',canActivate:[permissionGuard('audit.read')],loadComponent:()=>import('./features/audit-list/audit-list').then(m=>m.AuditList)},{path:':id',canActivate:[permissionGuard('audit.read')],loadComponent:()=>import('./features/audit-details/audit-details').then(m=>m.AuditDetails)}];
