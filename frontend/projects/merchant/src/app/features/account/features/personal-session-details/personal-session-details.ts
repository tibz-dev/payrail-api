import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Component,inject,signal,DestroyRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute,RouterLink,Router } from '@angular/router';
import { toSignal,takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject,combineLatest,switchMap,filter,defer,finalize,catchError,of } from 'rxjs';
import {FeedbackState,DialogService,NotificationService,PageHeader} from 'shared-ui';
import { PersonalSecurityStore } from '../../data-access/personal-security.store';
import { SessionStatus } from '../../../devices/ui/session-status/session-status';
import { MatButtonModule } from '@angular/material/button';
import { SessionStore } from 'shared-core';
import { PersonalSecurityApi } from '../../data-access/personal-security.api';
@Component({selector:'payrail-personal-session-details',imports:[MatCardModule,MatIconModule,PageHeader,MatButtonModule,DatePipe,RouterLink,FeedbackState,SessionStatus],providers:[PersonalSecurityStore],templateUrl:'./personal-session-details.html',styleUrl:'./personal-session-details.scss'})
export class PersonalSessionDetails {
 private readonly store=inject(PersonalSecurityStore);
 private readonly refresh=new BehaviorSubject(0);
 readonly state=toSignal(combineLatest([inject(ActivatedRoute).paramMap,this.refresh]).pipe(switchMap(([p])=>this.store.session(p.get('id')??''))),{initialValue:{item:null,loading:true,error:false}});
 private readonly api=inject(PersonalSecurityApi);
 private readonly session=inject(SessionStore);
 private readonly router=inject(Router);
 private readonly dialogs=inject(DialogService);
 private readonly notifications=inject(NotificationService);
 private readonly destroy=inject(DestroyRef);
 readonly current=toSignal(this.api.current().pipe(catchError(()=>of(null))),{initialValue:null});
 readonly busy=signal(false);
 revoke(){
 const item=this.state().item;if(!item||!['UNEXPIRED','INVALIDATED'].includes(item.status))return;
 const current=this.current();
 if(this.busy()||!current?.sessionId)return;
 this.busy.set(true);
 this.dialogs.confirm({title:'Revoke session',message:'Revoke this session? If it is your current session, you will be signed out.',confirmLabel:'Revoke'}).pipe(
 filter(result=>!!result&&this.state().item?.id===item.id),
 switchMap(()=>defer(()=>this.api.revoke(item.id))),
 takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))
 ).subscribe({next:()=>{this.notifications.success('Session revocation completed.');if(current.sessionId===item.id){this.session.clear();void this.router.navigate(['/login'],{replaceUrl:true});}else this.retry();},error:()=>this.notifications.error('Unable to revoke sessions.')});
 }
 retry(){this.refresh.next(this.refresh.value+1);}
}
