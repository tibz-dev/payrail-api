import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { PageEvent } from '@angular/material/paginator';
import { BehaviorSubject, switchMap } from 'rxjs';
import { DEFAULT_PAGE, PAGE_SIZES, PageSize } from 'shared-core';
import { FeedbackState, PageHeader, Paginator } from 'shared-ui';
import { DELIVERY_STATUSES, DeliveryStatus } from '../../data-access/webhooks.api';
import { WebhooksStore } from '../../data-access/webhooks.store';
import { DELIVERY_LABELS } from '../../ui/delivery-status/delivery-status';
import { WebhookTable } from '../../ui/webhook-table/webhook-table';

@Component({selector:'payrail-webhook-list',imports:[DecimalPipe,MatButtonModule,MatCardModule,MatIconModule,PageHeader,FeedbackState,Paginator,WebhookTable],providers:[WebhooksStore],templateUrl:'./webhook-list.html',styleUrl:'./webhook-list.scss'})
export class WebhookList {
  private readonly store = inject(WebhooksStore);
  private readonly refreshes = new BehaviorSubject<void>(undefined);
  readonly state = toSignal(this.refreshes.pipe(switchMap(()=>this.store.list())),{initialValue:{items:[],loading:true,error:false}});
  readonly statuses = DELIVERY_STATUSES;
  readonly labels = DELIVERY_LABELS;
  readonly status = signal<DeliveryStatus | ''>('');
  readonly page = signal(DEFAULT_PAGE);
  readonly filtered = computed(()=>this.state().items.filter(item=>!this.status()||item.status===this.status()));
  readonly items = computed(()=>{const {pageIndex,pageSize}=this.page();return this.filtered().slice(pageIndex*pageSize,(pageIndex+1)*pageSize);});
  refresh(){this.page.update(q=>({...q,pageIndex:0}));this.refreshes.next();}
  filterStatus(status:DeliveryStatus|''){this.status.set(status);this.page.update(q=>({...q,pageIndex:0}));}
  paginate(e:PageEvent){if(PAGE_SIZES.includes(e.pageSize as PageSize)&&Number.isSafeInteger(e.pageIndex)&&e.pageIndex>=0)this.page.set({pageIndex:e.pageSize===this.page().pageSize?e.pageIndex:0,pageSize:e.pageSize as PageSize});}
}
