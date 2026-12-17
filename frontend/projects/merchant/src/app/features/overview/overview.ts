import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { SessionStore, AuthService } from 'shared-core';
@Component({
  selector: 'payrail-overview',
  imports: [MatButtonModule],
  templateUrl: './overview.html',
  styleUrl: './overview.scss',
})
export class Overview {
  readonly profile = inject(SessionStore).profile;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  signOut(): void { this.auth.logoutLocally(); void this.router.navigateByUrl('/login'); }
}
