import { Injectable, inject } from '@angular/core';
import { catchError, defer, forkJoin, map, of, startWith } from 'rxjs';
import { DeliveryAttempt, WebhookDelivery, WebhooksApi } from './webhooks.api';

export interface WebhookListState { items: WebhookDelivery[]; loading: boolean; error: boolean; }
export interface WebhookDetailState { id: string; item: WebhookDelivery | null; attempts: DeliveryAttempt[]; loading: boolean; error: boolean; }

@Injectable()
export class WebhooksStore {
  private readonly api = inject(WebhooksApi);
  list() {
    return defer(()=>this.api.list()).pipe(
      map((items): WebhookListState=>({items,loading:false,error:false})),
      catchError(()=>of<WebhookListState>({items:[],loading:false,error:true})),
      startWith<WebhookListState>({items:[],loading:true,error:false}),
    );
  }
  details(id: string) {
    const empty = {id,item:null,attempts:[]};
    const valid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    if (!valid) return of<WebhookDetailState>({...empty,loading:false,error:true});
    return defer(()=>forkJoin({items:this.api.list(),attempts:this.api.attempts(id)})).pipe(
      map(({items,attempts}): WebhookDetailState=>({id,item:items.find(item=>item.id.toLowerCase()===id.toLowerCase())??null,attempts,loading:false,error:false})),
      catchError(()=>of<WebhookDetailState>({...empty,loading:false,error:true})),
      startWith<WebhookDetailState>({...empty,loading:true,error:false}),
    );
  }
}
