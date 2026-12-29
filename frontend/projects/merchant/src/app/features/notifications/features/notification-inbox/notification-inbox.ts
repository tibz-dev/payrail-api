import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Component,inject,signal,DestroyRef } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { toSignal,takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject,switchMap,filter,defer,finalize } from 'rxjs';
import { DEFAULT_PAGE,PAGE_SIZES,PageSize } from 'shared-core';
import { FeedbackState,Paginator,DialogService,NotificationService,PageHeader } from 'shared-ui';
import { NotificationsApi,NoticeQuery } from '../../data-access/notifications.api';
import { NotificationsStore,NotificationCounter } from '../../data-access/notifications.store';
import { NoticeRow } from '../../ui/notice-row/notice-row';
const initial:NoticeQuery={...DEFAULT_PAGE,unreadOnly:false};
@Component({selector:'payrail-notification-inbox',imports:[DecimalPipe,MatButtonModule,MatCardModule,MatIconModule,PageHeader,FeedbackState,Paginator,NoticeRow],providers:[NotificationsStore],templateUrl:'./notification-inbox.html',styleUrl:'./notification-inbox.scss'})
export class NotificationInbox {
 private readonly store=inject(NotificationsStore);
 private readonly api=inject(NotificationsApi);
 private readonly counter=inject(NotificationCounter);
 private readonly dialogs=inject(DialogService);
 private readonly messages=inject(NotificationService);
 private readonly destroy=inject(DestroyRef);
 private readonly requests=new BehaviorSubject(initial);
 readonly state=toSignal(this.requests.pipe(switchMap(q=>this.store.list(q))),{initialValue:{page:{items:[],total:0},query:initial,loading:true,error:false}});
 readonly busy=signal(false);
 readonly unreadCount=toSignal(this.counter.count$,{initialValue:null});
 unreadOnly(value:boolean){if(!this.busy()&&value!==this.requests.value.unreadOnly)this.requests.next({...this.requests.value,unreadOnly:value,pageIndex:0});}
 paginate(e:PageEvent){if(!this.busy()&&PAGE_SIZES.includes(e.pageSize as PageSize)&&Number.isSafeInteger(e.pageIndex)&&e.pageIndex>=0&&e.pageIndex*e.pageSize<=100000)this.requests.next({...this.requests.value,pageIndex:e.pageSize===this.requests.value.pageSize?e.pageIndex:0,pageSize:e.pageSize as PageSize});}
 retry(){if(this.busy())return;this.requests.next(this.requests.value);this.counter.update();}
 readAll(){if(this.busy())return;this.busy.set(true);this.dialogs.confirm({title:'Mark all as read',message:'Mark all notifications in this workspace as read?',confirmLabel:'Mark all as read'}).pipe(filter(r=>!!r),switchMap(()=>defer(()=>this.api.readAll())),takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))).subscribe({next:r=>{this.counter.update();this.requests.next({...this.requests.value,pageIndex:0});this.messages.success(r.affected+' notifications marked as read.');},error:()=>this.messages.error('Unable to mark notifications as read.')});}
}
