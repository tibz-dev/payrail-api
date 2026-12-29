import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Component,inject,signal,DestroyRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { toSignal,takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject,combineLatest,switchMap,filter,finalize,defer } from 'rxjs';
import { FeedbackState,DialogService,NotificationService,PageHeader } from 'shared-ui';
import { DeviceDetailsStore } from '../../data-access/device-details.store';
import { SessionStore } from 'shared-core';
import { DeviceStatus } from '../../ui/device-status/device-status';
import { DeviceActions } from '../../ui/device-actions/device-actions';
import { DeviceActionsApi } from '../../data-access/device-actions.api';
@Component({selector:'payrail-device-details',imports:[MatButtonModule,MatCardModule,MatIconModule,PageHeader,DeviceStatus,DatePipe,RouterLink,FeedbackState,DeviceActions],providers:[DeviceDetailsStore],templateUrl:'./device-details.html',styleUrl:'./device-details.scss'})
export class DeviceDetails {
 private readonly store=inject(DeviceDetailsStore);
 private readonly refresh=new BehaviorSubject(0);
 readonly state=toSignal(combineLatest([inject(ActivatedRoute).paramMap,this.refresh]).pipe(switchMap(([p])=>this.store.load(p.get('id')??''))),{initialValue:{item:null,loading:true,error:false}});
 private readonly session=inject(SessionStore);
 private readonly api=inject(DeviceActionsApi);
 private readonly dialogs=inject(DialogService);
 private readonly notifications=inject(NotificationService);
 private readonly destroy=inject(DestroyRef);
 readonly busy=signal(false);
 allowed(){return this.session.hasPermission('merchant.manage');}
 canBlock(){const item=this.state().item;return !!item&&this.allowed()&&item.user_id!==this.session.profile()?.userId&&!item.blocked_at;}
 manage(action:'block'|'restore'){
 const item=this.state().item;
 if(!item||this.busy()||!this.allowed()||(action==='block'?!this.canBlock():!item.blocked_at))return;
 const blocking=action==='block';
 this.busy.set(true);
 this.dialogs.confirm({title:blocking?'Block device':'Restore device',message:blocking?'Block this registered device? Its active sessions will be revoked.':'Restore this registered device? Previously revoked sessions remain revoked.',confirmLabel:blocking?'Block device':'Restore device',requireReason:blocking}).pipe(
 filter(result=>!!result&&this.allowed()&&this.state().item?.id===item.id&&(!blocking||(this.canBlock()&&!!result.reason?.trim()))),
 switchMap(result=>defer(()=>blocking?this.api.block(item.id,result?.reason??''):this.api.restore(item.id))),
 takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))
 ).subscribe({next:()=>{this.notifications.success(blocking?'Device blocked.':'Device restored.');if(this.state().item?.id===item.id)this.retry();},error:()=>this.notifications.error('Unable to update device access.')});
 }
 retry(){this.refresh.next(this.refresh.value+1);}
}
