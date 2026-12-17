import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { API_CONFIG } from './api-config';

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, readonly requestId: string | null) {
    super('PayRail API request failed');
    this.name = 'ApiError';
  }
}
export const apiErrorInterceptor: HttpInterceptorFn = (request, next) => {
  const base = inject(API_CONFIG).baseUrl.replace(/\/$/, '');
  if (!request.url.startsWith(base + '/api/v1/')) return next(request);
  return next(request).pipe(catchError((error: unknown) => {
    if (!(error instanceof HttpErrorResponse)) return throwError(() => error);
    const detail = error.error?.error;
    return throwError(() => new ApiError(error.status,
      typeof detail?.code === 'string' ? detail.code : 'REQUEST_FAILED',
      typeof detail?.requestId === 'string' ? detail.requestId : null));
  }));
};
