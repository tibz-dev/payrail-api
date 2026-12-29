import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { MatTableModule } from '@angular/material/table';
import { RouterLink } from '@angular/router';
import { DeviceSession } from '../../data-access/device-sessions.api';
import { SessionStatus } from '../session-status/session-status';

@Component({
  selector: 'payrail-session-table',
  imports: [RouterLink, DatePipe, MatTableModule, SessionStatus],
  templateUrl: './session-table.html',
  styleUrl: './session-table.scss',
})
export class SessionTable {
  readonly items = input.required<DeviceSession[]>();
  readonly columns = ['session', 'status', 'created', 'expires'];
}
