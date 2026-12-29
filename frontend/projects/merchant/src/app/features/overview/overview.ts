import { Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SessionStore } from 'shared-core';
import { FeedbackState, PageHeader } from 'shared-ui';
import { PaymentTable } from '../payments/ui/payment-table/payment-table';
import { OverviewStore } from './data-access/overview.store';
import { recentBreakdown } from './data-access/overview-data';
import { MetricCard } from './ui/metric-card/metric-card';

@Component({
  selector: 'payrail-overview',
  imports: [DatePipe, RouterLink, MatButtonModule, MatCardModule, MatIconModule, FeedbackState, PageHeader, PaymentTable, MetricCard],
  providers: [OverviewStore],
  templateUrl: './overview.html',
  styleUrl: './overview.scss',
})
export class Overview {
  private readonly session = inject(SessionStore);
  readonly profile = this.session.profile;
  readonly canReadPayments = computed(() => this.session.hasPermission('payments.read'));
  readonly store = inject(OverviewStore);
  readonly breakdown = computed(() => {
    const state = this.store.state();
    return state.kind === 'ready' ? recentBreakdown(state.data.recent) : [];
  });
}
