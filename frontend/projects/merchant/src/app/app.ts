import { Component, inject, signal } from '@angular/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiLoading } from './loading.interceptor';
import { RouterOutlet } from '@angular/router';
import { ThemePreference } from './layout/theme-preference/theme-preference';

@Component({
  imports: [RouterOutlet, MatProgressSpinnerModule],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  constructor() { inject(ThemePreference); }
  protected readonly loading = inject(ApiLoading).pending;
  protected readonly title = signal('merchant');
}
