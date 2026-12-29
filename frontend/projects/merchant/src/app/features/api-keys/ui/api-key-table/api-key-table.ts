import { Component, computed, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { ApiKeySummary } from '../../data-access/api-keys.api';

@Component({
  selector: 'payrail-api-key-table',
  imports: [DatePipe, MatTableModule, MatButtonModule],
  templateUrl: './api-key-table.html',
  styleUrl: './api-key-table.scss',
})
export class ApiKeyTable {
  readonly items = input.required<ApiKeySummary[]>();
  readonly canManage = input(false);
  readonly busy = input(false);
  readonly revoke = output<string>();
  readonly columns = computed(() => this.canManage() ? ['key','status','created','actions'] : ['key','status','created']);
  requestRevoke(item: ApiKeySummary) {
    if (this.canManage() && !this.busy() && item.status === 'ACTIVE') this.revoke.emit(item.id);
  }
}
