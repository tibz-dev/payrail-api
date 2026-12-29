import { Component, computed, input } from '@angular/core';
import { SessionStatus as Status } from '../../data-access/device-sessions.api';

const LABELS: Record<Status, string> = {
  UNEXPIRED: 'Unexpired', EXPIRED: 'Expired', REVOKED: 'Revoked', INVALIDATED: 'Invalidated',
};

@Component({
  selector: 'payrail-session-status',
  templateUrl: './session-status.html',
  styleUrl: './session-status.scss',
})
export class SessionStatus {
  readonly status = input.required<Status>();
  readonly label = computed(() => LABELS[this.status()]);
}
