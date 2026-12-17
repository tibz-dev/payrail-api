import { Component, inject } from '@angular/core';
import { SessionStore } from 'shared-core';
@Component({
  selector: 'payrail-overview',
  templateUrl: './overview.html',
  styleUrl: './overview.scss',
})
export class Overview {
  readonly profile = inject(SessionStore).profile;
}
