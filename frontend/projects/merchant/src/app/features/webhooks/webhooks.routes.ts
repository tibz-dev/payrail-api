import { Routes } from '@angular/router';
import { permissionGuard } from 'shared-core';

export const WEBHOOK_ROUTES: Routes = [
  { path: '', pathMatch: 'full', canActivate: [permissionGuard('webhooks.read')], loadComponent: () => import('./features/webhook-list/webhook-list').then(m => m.WebhookList) },
  { path: ':id', canActivate: [permissionGuard('webhooks.read')], loadComponent: () => import('./features/webhook-details/webhook-details').then(m => m.WebhookDetails) },
];
