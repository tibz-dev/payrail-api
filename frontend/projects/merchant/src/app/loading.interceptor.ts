import { HttpInterceptorFn } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { defer, finalize } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ApiLoading {
  private readonly count = signal(0);
  readonly pending = this.count.asReadonly();
  begin(): void { this.count.update(n => n + 1); }
  end(): void { this.count.update(n => Math.max(0, n - 1)); }
}

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(ApiLoading);
  if (!req.url.startsWith('/api/')) return next(req);
  return defer(() => {
    loading.begin();
    return defer(() => next(req)).pipe(finalize(() => loading.end()));
  });
};
