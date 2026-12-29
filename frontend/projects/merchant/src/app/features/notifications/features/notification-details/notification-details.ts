import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Component,inject,signal,DestroyRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { toSignal,takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject,combineLatest,switchMap,defer,finalize } from 'rxjs';
import { FeedbackState,NotificationService,PageHeader } from 'shared-ui';
import { NoticeStatus } from '../../ui/notice-status/notice-status';
import { NotificationsApi } from '../../data-access/notifications.api';
import { NotificationsStore,NotificationCounter } from '../../data-access/notifications.store';
@Component({selector:'payrail-notification-details',imports:[DatePipe,RouterLink,MatButtonModule,MatCardModule,MatIconModule,PageHeader,NoticeStatus,FeedbackState],providers:[NotificationsStore],templateUrl:'./notification-details.html',styleUrl:'./notification-details.scss'})
export class NotificationDetails {
 private readonly store=inject(NotificationsStore);
 private readonly api=inject(NotificationsApi);
 private readonly counter=inject(NotificationCounter);
 private readonly messages=inject(NotificationService);
 private readonly destroy=inject(DestroyRef);
 private readonly refresh=new BehaviorSubject(0);
 readonly state=toSignal(combineLatest([inject(ActivatedRoute).paramMap,this.refresh]).pipe(switchMap(([p])=>this.store.details(p.get('id')??''))),{initialValue:{item:null,loading:true,error:false}});
 readonly busy=signal(false);
 retry(){this.refresh.next(this.refresh.value+1);}
 read(){const n=this.state().item;if(!n||n.read_at||this.busy())return;this.busy.set(true);defer(()=>this.api.read(n.id)).pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))).subscribe({next:()=>{this.counter.update();if(this.state().item?.id===n.id)this.retry();},error:()=>this.messages.error('Unable to mark notification as read.')});}
}
