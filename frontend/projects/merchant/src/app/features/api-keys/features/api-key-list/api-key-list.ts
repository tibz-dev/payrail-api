import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { PageEvent } from '@angular/material/paginator';
import { BehaviorSubject, defer, filter, finalize, switchMap } from 'rxjs';
import { DEFAULT_PAGE, PAGE_SIZES, PageSize, SessionStore } from 'shared-core';
import { DialogService, FeedbackState, NotificationService, PageHeader, Paginator } from 'shared-ui';
import { ApiKeysApi, ApiKeyStatus } from '../../data-access/api-keys.api';
import { ApiKeysStore } from '../../data-access/api-keys.store';
import { ApiKeyTable } from '../../ui/api-key-table/api-key-table';

@Component({
  selector: 'payrail-api-key-list',
  imports: [DecimalPipe, MatButtonModule, MatCardModule, MatIconModule, PageHeader, Paginator, FeedbackState, ApiKeyTable],
  providers: [ApiKeysStore],
  templateUrl: './api-key-list.html',
  styleUrl: './api-key-list.scss',
})
export class ApiKeyList {
  private readonly store = inject(ApiKeysStore);
  private readonly api = inject(ApiKeysApi);
  private readonly session = inject(SessionStore);
  private readonly dialogs = inject(DialogService);
  private readonly messages = inject(NotificationService);
  private readonly destroy = inject(DestroyRef);
  private readonly refreshes = new BehaviorSubject<void>(undefined);
  readonly state = toSignal(this.refreshes.pipe(switchMap(() => this.store.load())), {initialValue: {items: [], loading: true, error: false}});
  readonly busy = signal(false);
  // The full key is kept only in this component's memory and never included in a URL or persisted.
  private readonly generated = signal<{ref: string; key: string} | null>(null);
  readonly revealed = computed(() => { const value = this.generated(); return value && this.sameWorkspace(value.ref) ? value.key : null; });
  readonly status = signal<ApiKeyStatus | ''>('');
  readonly page = signal(DEFAULT_PAGE);
  readonly filtered = computed(() => this.state().items.filter(item => !this.status() || item.status === this.status()));
  readonly items = computed(() => {
    const {pageIndex, pageSize} = this.page();
    return this.filtered().slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
  });
  constructor() {
    effect(() => { const value = this.generated(); if (value && !this.sameWorkspace(value.ref)) this.generated.set(null); });
    this.destroy.onDestroy(() => this.generated.set(null));
  }
  canManage() { return this.session.hasPermission('api_keys.read') && this.session.hasPermission('api_keys.manage'); }
  private workspace() { return this.session.profile()?.workspace.merchantRef; }
  private sameWorkspace(ref: string | undefined) { return !!ref && this.workspace() === ref && this.canManage(); }
  refresh() { this.page.update(q=>({...q,pageIndex:0})); this.refreshes.next(); }
  filterStatus(value: ApiKeyStatus | '') { this.status.set(value); this.page.update(q=>({...q,pageIndex:0})); }
  paginate(e: PageEvent) {
    if (PAGE_SIZES.includes(e.pageSize as PageSize) && Number.isSafeInteger(e.pageIndex) && e.pageIndex >= 0) {
      this.page.set({ pageIndex: e.pageSize === this.page().pageSize ? e.pageIndex : 0, pageSize: e.pageSize as PageSize });
    }
  }
  create() {
    if (!this.canManage() || this.busy() || this.revealed()) return;
    const ref = this.workspace();
    this.busy.set(true);
    this.dialogs.confirm({title:'Create sandbox API key',message:'Create a new test credential? The full key will be shown once.',confirmLabel:'Create key'}).pipe(
      filter(result=>!!result && this.sameWorkspace(ref)),
      switchMap(()=>defer(()=>this.api.create())),
      takeUntilDestroyed(this.destroy),
      finalize(()=>this.busy.set(false)),
    ).subscribe({
      next: result => { if(ref && this.sameWorkspace(ref)){this.generated.set({ref,key:result.apiKey});this.refresh();} },
      error: () => this.messages.error('Unable to create API key. Refresh the list before trying again.'),
    });
  }
  dismissKey() { this.generated.set(null); }
  async copyKey() {
    const key = this.revealed();
    if (!key || !this.canManage()) return;
    try { await navigator.clipboard.writeText(key); this.messages.success('API key copied.'); }
    catch { this.messages.error('Copy unavailable. Select the displayed key and copy it manually.'); }
  }
  revoke(id: string) {
    const item = this.state().items.find(key=>key.id===id && key.status==='ACTIVE');
    if (!item || !this.canManage() || this.busy() || this.revealed() || this.state().loading || this.state().error) return;
    const ref = this.workspace();
    this.busy.set(true);
    this.dialogs.confirm({title:'Revoke API key',message:'Revoke the sandbox key ending in '+item.lastFour+'? Integrations using it will no longer authenticate.',confirmLabel:'Revoke key'}).pipe(
      filter(result=>!!result&&this.sameWorkspace(ref)&&this.state().items.some(key=>key.id===id&&key.status==='ACTIVE')),
      switchMap(()=>defer(()=>this.api.revoke(id))),
      takeUntilDestroyed(this.destroy),
      finalize(()=>this.busy.set(false)),
    ).subscribe({
      next:()=>{this.messages.success('API key revoked.');this.refresh();},
      error:()=>this.messages.error('Unable to revoke API key.'),
    });
  }
}
