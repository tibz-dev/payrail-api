import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatListModule } from '@angular/material/list';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { ThemePreference } from '../theme-preference/theme-preference';
import { MatIconModule } from '@angular/material/icon';
import { BreakpointObserver } from '@angular/cdk/layout';
import { toSignal } from '@angular/core/rxjs-interop';
import { map } from 'rxjs';
import { AuthService, SessionStore } from 'shared-core';

import { NotificationBell } from '../../features/notifications/ui/notification-bell/notification-bell';

@Component({
  selector: 'payrail-workspace-shell',
  imports: [MatMenuModule, NotificationBell, RouterOutlet, RouterLink, RouterLinkActive, MatSidenavModule, MatToolbarModule, MatListModule, MatButtonModule, MatIconModule],
  templateUrl: './workspace-shell.html',
  styleUrl: './workspace-shell.scss',
})
export class WorkspaceShell {
  readonly theme = inject(ThemePreference);
  readonly profile = inject(SessionStore).profile;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  readonly compact = toSignal(inject(BreakpointObserver).observe('(max-width: 767px)').pipe(map(result => result.matches)), { initialValue: false });
  readonly mobileOpen = signal(false);
  signOut(): void {
    this.auth.logoutLocally();
    void this.router.navigateByUrl('/login');
  }
}
