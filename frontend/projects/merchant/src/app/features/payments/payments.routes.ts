import { Routes } from '@angular/router';
import { permissionGuard } from 'shared-core';
export const PAYMENT_ROUTES: Routes = [
  { path: '', canActivate: [permissionGuard('payments.read')], loadComponent: () => import('./features/payment-list/payment-list').then(m => m.PaymentList) },
  { path: ':id', canActivate: [permissionGuard('payments.read')], loadComponent: () => import('./features/payment-details/payment-details').then(m => m.PaymentDetailsPage) },
];
