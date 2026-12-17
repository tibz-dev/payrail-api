import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { API_CONFIG } from './api-config';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly config = inject(API_CONFIG);

  private url(path: string): string {
    if (!/^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(path)) {
      throw new Error('Invalid API path');
    }
    return this.config.baseUrl.replace(/\/$/, '') + path;
  }

  get<T>(path: string, params?: HttpParams) {
    return this.http.get<T>(this.url(path), { params });
  }
  post<T>(path: string, body: unknown) {
    return this.http.post<T>(this.url(path), body);
  }
  patch<T>(path: string, body: unknown) {
    return this.http.patch<T>(this.url(path), body);
  }
  delete<T>(path: string) {
    return this.http.delete<T>(this.url(path));
  }
}
