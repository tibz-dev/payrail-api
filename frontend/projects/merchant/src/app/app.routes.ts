import { Routes } from '@angular/router';
import { authGuard } from 'shared-core';
export const routes: Routes = [
  { path: 'forgot-password', data: { activation: false }, loadComponent: () => import('./features/auth/recovery-request/recovery-request').then(m => m.RecoveryRequest) },
  { path: 'resend-activation', data: { activation: true }, loadComponent: () => import('./features/auth/recovery-request/recovery-request').then(m => m.RecoveryRequest) },
  { path: 'reset-password', data: { activation: false }, loadComponent: () => import('./features/auth/recovery-complete/recovery-complete').then(m => m.RecoveryComplete) },
  { path: 'activate', data: { activation: true }, loadComponent: () => import('./features/auth/recovery-complete/recovery-complete').then(m => m.RecoveryComplete) },
  { path: 'register', loadComponent: () => import('./features/auth/register/register').then(m => m.Register) },
  { path: 'login', loadComponent: () => import('./features/auth/login/login').then(m => m.Login) },
  { path: 'overview', canActivate: [authGuard], loadComponent: () => import('./features/overview/overview').then(m => m.Overview) },
  { path: '', pathMatch: 'full', redirectTo: 'overview' },
  { path: '**', redirectTo: 'login' },
];
