import { Component, inject, signal, computed, DestroyRef } from '@angular/core';
import { NavigationEnd,Router,RouterLink,RouterLinkActive,RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { SessionStore } from 'shared-core';
import { NAV } from '../../data/public-content';

@Component({selector:'payrail-public-shell',imports:[RouterLink,RouterLinkActive,RouterOutlet,MatIconModule],templateUrl:'./public-shell.html',styleUrl:'./public-shell.scss'})
export class PublicShell {
  private readonly router=inject(Router);
  private readonly session=inject(SessionStore);
  readonly nav=NAV;
  readonly menuOpen=signal(false);
  readonly portal=computed(()=>this.session.token()&&this.session.profile()?'/overview':'/login');
  readonly year=new Date().getFullYear();
  constructor(){
    this.router.events.pipe(filter(event=>event instanceof NavigationEnd),takeUntilDestroyed(inject(DestroyRef))).subscribe(()=>this.menuOpen.set(false));
  }
}
