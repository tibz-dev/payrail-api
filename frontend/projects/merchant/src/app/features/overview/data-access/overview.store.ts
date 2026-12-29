import { Injectable, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, catchError, combineLatest, distinctUntilChanged, map, of, startWith, switchMap } from 'rxjs';
import { SessionStore } from 'shared-core';
import { PaymentsApi } from '../../payments/data-access/payments.api';
import { loadOverview, OverviewState } from './overview-data';

@Injectable()
export class OverviewStore {
  private readonly api = inject(PaymentsApi);
  private readonly session = inject(SessionStore);
  private readonly refreshes = new BehaviorSubject<void>(undefined);
  private readonly workspace = toObservable(this.session.profile).pipe(
    map(profile => this.session.hasPermission('payments.read') ? profile?.workspace.merchantRef ?? null : null),
    distinctUntilChanged(),
  );

  readonly state = toSignal(
    combineLatest([this.workspace, this.refreshes]).pipe(
      switchMap(([merchantRef]) => {
        if (!merchantRef) return of<OverviewState>({ kind: 'unavailable' });
        return loadOverview(this.api).pipe(
          map((data): OverviewState => ({ kind: 'ready', data, loadedAt: new Date() })),
          startWith<OverviewState>({ kind: 'loading' }),
          catchError(() => of<OverviewState>({ kind: 'error' })),
        );
      }),
    ),
    { initialValue: { kind: 'loading' } as OverviewState },
  );

  refresh(): void { this.refreshes.next(); }
}
