import { Component,inject,signal,DestroyRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { toSignal,takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject,combineLatest,map,switchMap,filter,defer,finalize } from 'rxjs';
import { FeedbackState,DialogService,NotificationService,PageHeader } from 'shared-ui';
import { DeviceSessionsStore } from '../../data-access/device-sessions.store';
import { SessionStatus } from '../../ui/session-status/session-status';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { SessionStore } from 'shared-core';
import { DeviceSessionsApi } from '../../data-access/device-sessions.api';
@Component({selector:'payrail-session-details',imports:[MatCardModule,MatIconModule,PageHeader,MatButtonModule,DatePipe,RouterLink,FeedbackState,SessionStatus],providers:[DeviceSessionsStore],templateUrl:'./session-details.html',styleUrl:'./session-details.scss'})
export class SessionDetails {
 private readonly store=inject(DeviceSessionsStore);
 private readonly route=inject(ActivatedRoute);
 private readonly refresh=new BehaviorSubject(0);
 readonly id=toSignal(this.route.paramMap.pipe(map(p=>p.get('id')??'')),{initialValue:''});
 readonly state=toSignal(combineLatest([this.route.paramMap,this.refresh]).pipe(switchMap(([p])=>this.store.details(p.get('id')??'',p.get('sessionId')??''))),{initialValue:{item:null,loading:true,error:false}});
 private readonly session=inject(SessionStore);
 private readonly api=inject(DeviceSessionsApi);
 private readonly dialogs=inject(DialogService);
 private readonly notifications=inject(NotificationService);
 private readonly destroy=inject(DestroyRef);
 readonly busy=signal(false);
 canRevoke(){const item=this.state().item;return !!item&&item.user_id!==this.session.profile()?.userId&&this.session.hasPermission('merchant.manage')&&(item.status==='UNEXPIRED'||item.status==='INVALIDATED');}
 revoke(){
 const item=this.state().item;
 if(!item||!this.canRevoke()||this.busy())return;
 this.busy.set(true);
 this.dialogs.confirm({title:'Revoke session',message:'Revoke this session? The user will need to sign in again to obtain a new session.',confirmLabel:'Revoke session',requireReason:true}).pipe(
 filter(result=>!!result?.reason?.trim()&&this.canRevoke()&&this.state().item?.id===item.id&&this.state().item?.device_id===item.device_id),
 switchMap(result=>defer(()=>this.api.revoke(item.device_id,item.id,result?.reason??''))),
 takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))
 ).subscribe({next:()=>{this.notifications.success('Session revocation request completed.');if(this.state().item?.id===item.id)this.retry();},error:()=>this.notifications.error('Unable to revoke session.')});
 }
 retry(){this.refresh.next(this.refresh.value+1);}
}
