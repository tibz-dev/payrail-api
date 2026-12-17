import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { API_CONFIG } from '../api/api-config';
import { SessionStore } from './session.store';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const base = inject(API_CONFIG).baseUrl.replace(/\/$/, '');
  const store = inject(SessionStore);
  const token = store.token();
  const path = request.url.startsWith(base + '/api/v1/') ? request.url.slice(base.length) : '';
  if (!/^\/api\/v1\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(path) ||
      request.url.startsWith(base + '/api/v1/auth/') || !token ||
      request.headers.has('X-API-Key') || request.headers.has('Authorization')) {
    return next(request);
  }
  return next(request.clone({ setHeaders: { Authorization: 'Bearer ' + token } }));
};
