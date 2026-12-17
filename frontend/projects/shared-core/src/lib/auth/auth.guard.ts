import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionStore } from './session.store';

export const authGuard: CanActivateFn = () => {
  const session = inject(SessionStore);
  return session.token() && session.profile() ? true : inject(Router).createUrlTree(['/login']);
};
export const permissionGuard = (permission: string): CanActivateFn => () =>
  inject(SessionStore).hasPermission(permission) ? true : inject(Router).createUrlTree(['/forbidden']);
