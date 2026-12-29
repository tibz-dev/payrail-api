import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { AuditEvent } from '../../data-access/audit.api';

@Component({
  selector: 'payrail-audit-table',
  imports: [DatePipe, RouterLink, MatTableModule],
  templateUrl: './audit-table.html',
  styleUrl: './audit-table.scss',
})
export class AuditTable {
  readonly items = input.required<AuditEvent[]>();
  readonly columns = ['event', 'resource', 'actor', 'created'];
}
