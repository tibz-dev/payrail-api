import { Routes } from '@angular/router';
import { authGuard } from 'shared-core';
import { PUBLIC_ROUTES } from './features/public-site/public-site.routes';
export const routes: Routes = [
  { path: 'verify-email', loadComponent: () => import('./features/auth/verify-email/verify-email').then(m => m.VerifyEmail) },
  { path: 'forgot-password', data: { activation: false }, loadComponent: () => import('./features/auth/recovery-request/recovery-request').then(m => m.RecoveryRequest) },
  { path: 'resend-activation', data: { activation: true }, loadComponent: () => import('./features/auth/recovery-request/recovery-request').then(m => m.RecoveryRequest) },
  { path: 'reset-password', data: { activation: false }, loadComponent: () => import('./features/auth/recovery-complete/recovery-complete').then(m => m.RecoveryComplete) },
  { path: 'activate', data: { activation: true }, loadComponent: () => import('./features/auth/recovery-complete/recovery-complete').then(m => m.RecoveryComplete) },
  { path: 'register', loadComponent: () => import('./features/auth/register/register').then(m => m.Register) },
  { path: 'login', loadComponent: () => import('./features/auth/login/login').then(m => m.Login) },
  { path: '', loadComponent: () => import('./features/public-site/layout/public-shell/public-shell').then(m => m.PublicShell), children: PUBLIC_ROUTES },
  { path: '', canActivate: [authGuard], canActivateChild: [authGuard], loadComponent: () => import('./layout/workspace-shell/workspace-shell').then(m => m.WorkspaceShell), children: [
    { path: 'forbidden', loadComponent: () => import('./layout/forbidden/forbidden').then(m => m.Forbidden) },
    { path: 'audit-logs', loadChildren: () => import('./features/audit-logs/audit.routes').then(m => m.AUDIT_ROUTES) },
    { path: 'notifications', loadChildren: () => import('./features/notifications/notifications.routes').then(m => m.NOTIFICATION_ROUTES) },
    { path: 'account', loadChildren: () => import('./features/account/account.routes').then(m => m.ACCOUNT_ROUTES) },
    { path: 'devices', loadChildren: () => import('./features/devices/devices.routes').then(m => m.DEVICE_ROUTES) },
    { path: 'users', loadChildren: () => import('./features/users/users.routes').then(m => m.USER_ROUTES) },
    { path: 'api-keys', loadChildren: () => import('./features/api-keys/api-keys.routes').then(m => m.API_KEY_ROUTES) },
    { path: 'webhooks', loadChildren: () => import('./features/webhooks/webhooks.routes').then(m => m.WEBHOOK_ROUTES) },
    { path: 'payments', loadChildren: () => import('./features/payments/payments.routes').then(m => m.PAYMENT_ROUTES) },
    { path: 'overview', loadComponent: () => import('./features/overview/overview').then(m => m.Overview) },
  ] },
  { path: '**', redirectTo: 'not-found' },
];
