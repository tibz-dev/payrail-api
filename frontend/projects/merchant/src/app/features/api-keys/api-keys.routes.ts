import { Routes } from '@angular/router';
import { permissionGuard } from 'shared-core';

export const API_KEY_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard('api_keys.read')], loadComponent: () => import('./features/api-key-list/api-key-list').then(m => m.ApiKeyList) },
];
