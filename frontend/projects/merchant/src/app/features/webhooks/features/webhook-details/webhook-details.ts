import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { BehaviorSubject, combineLatest, defer, filter, finalize, switchMap } from 'rxjs';
import { ApiError, SessionStore } from 'shared-core';
import { DialogService, FeedbackState, NotificationService, PageHeader } from 'shared-ui';
import { WebhooksApi } from '../../data-access/webhooks.api';
import { WebhooksStore } from '../../data-access/webhooks.store';
import { canReplayDelivery } from '../../data-access/webhook-policy';
import { DeliveryStatus } from '../../ui/delivery-status/delivery-status';

@Component({selector:'payrail-webhook-details',imports:[DatePipe,RouterLink,MatButtonModule,MatCardModule,MatIconModule,PageHeader,FeedbackState,DeliveryStatus],providers:[WebhooksStore],templateUrl:'./webhook-details.html',styleUrl:'./webhook-details.scss'})
export class WebhookDetails {
  private readonly store = inject(WebhooksStore);
  private readonly api = inject(WebhooksApi);
  private readonly session = inject(SessionStore);
  private readonly dialogs = inject(DialogService);
  private readonly messages = inject(NotificationService);
  private readonly destroy = inject(DestroyRef);
  private readonly refreshes = new BehaviorSubject<void>(undefined);
  readonly state = toSignal(combineLatest([inject(ActivatedRoute).paramMap,this.refreshes]).pipe(
    switchMap(([params])=>this.store.details(params.get('id')??'')),
  ),{initialValue:{id:'',item:null,attempts:[],loading:true,error:false}});
  readonly busy = signal(false);
  canManage(){return this.session.hasPermission('webhooks.read')&&this.session.hasPermission('webhooks.manage');}
  canReplay(){return !this.state().loading&&!this.state().error&&this.canManage()&&canReplayDelivery(this.state().item);}
  refresh(){this.refreshes.next();}
  replay(){
    const item = this.state().item;
    const ref = this.session.profile()?.workspace.merchantRef;
    if(!item||!ref||!this.canReplay()||this.busy())return;
    this.busy.set(true);
    this.dialogs.confirm({title:'Replay webhook delivery',message:'Request another delivery of this sandbox event? The endpoint may receive the same event again. The server will verify replay eligibility.',confirmLabel:'Request replay'}).pipe(
      filter(result=>!!result&&this.canReplay()&&this.state().item?.id===item.id&&this.session.profile()?.workspace.merchantRef===ref),
      switchMap(()=>defer(()=>this.api.replay(item.id))),
      takeUntilDestroyed(this.destroy),
      finalize(()=>this.busy.set(false)),
    ).subscribe({
      next:()=>{this.messages.success('Replay accepted. Delivery is not yet confirmed.');if(this.state().item?.id===item.id)this.refresh();},
      error:error=>{this.messages.error(error instanceof ApiError&&error.status===409?'Delivery is no longer eligible for replay.':'Unable to request replay.');if(this.state().item?.id===item.id)this.refresh();},
    });
  }
}
