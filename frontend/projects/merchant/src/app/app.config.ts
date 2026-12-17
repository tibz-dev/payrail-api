import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { API_CONFIG, authInterceptor, apiErrorInterceptor } from 'shared-core';
import { routes } from './app.routes';
export const appConfig: ApplicationConfig = {
  providers: [provideBrowserGlobalErrorListeners(), provideRouter(routes), provideHttpClient(withInterceptors([authInterceptor, apiErrorInterceptor])), { provide: API_CONFIG, useValue: { baseUrl: '' } }],
};
