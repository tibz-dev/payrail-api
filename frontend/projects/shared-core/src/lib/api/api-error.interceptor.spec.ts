import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { API_CONFIG } from './api-config';
import { ApiError, apiErrorInterceptor } from './api-error.interceptor';
describe('API error interceptor', () => {
  function setup() {
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(withInterceptors([apiErrorInterceptor])), provideHttpClientTesting(),
      { provide: API_CONFIG, useValue: { baseUrl: '' } },
    ] });
    return { http: TestBed.inject(HttpClient), mock: TestBed.inject(HttpTestingController) };
  }
  afterEach(() => TestBed.inject(HttpTestingController).verify());
  it('normalizes API errors without exposing backend messages', () => {
    const { http, mock } = setup();
    const error = vi.fn();
    http.get('/api/v1/users/me').subscribe({ error });
    mock.expectOne('/api/v1/users/me').flush({ error: { code: 'UNAUTHORIZED', requestId: 'test-id', message: 'private detail' } }, { status: 401, statusText: 'Unauthorized' });
    expect(error).toHaveBeenCalledWith(expect.objectContaining({ status: 401, code: 'UNAUTHORIZED', requestId: 'test-id' }));
    expect(error.mock.calls[0][0]).toBeInstanceOf(ApiError);
    expect(error.mock.calls[0][0].message).not.toContain('private detail');
  });
  it('handles unstructured errors', () => {
    const { http, mock } = setup();
    const error = vi.fn();
    http.get('/api/v1/users/me').subscribe({ error });
    mock.expectOne('/api/v1/users/me').flush(null, { status: 503, statusText: 'Unavailable' });
    expect(error).toHaveBeenCalledWith(expect.objectContaining({ status: 503, code: 'REQUEST_FAILED', requestId: null }));
  });
});
