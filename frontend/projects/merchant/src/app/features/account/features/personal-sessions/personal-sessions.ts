import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Component,inject,signal,DestroyRef } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink,Router } from '@angular/router';
import { toSignal,takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject,switchMap,filter,defer,finalize,catchError,of } from 'rxjs';
import { DEFAULT_PAGE,PAGE_SIZES,PageSize,PageQuery } from 'shared-core';
import { PageEvent } from '@angular/material/paginator';
import {FeedbackState,Paginator,DialogService,NotificationService,PageHeader} from 'shared-ui';
import { PersonalSecurityStore } from '../../data-access/personal-security.store';
import { SessionStatus } from '../../../devices/ui/session-status/session-status';
import { MatButtonModule } from '@angular/material/button';
import { SessionStore } from 'shared-core';
import { PersonalSecurityApi } from '../../data-access/personal-security.api';
@Component({selector:'payrail-personal-sessions',imports:[MatCardModule,MatIconModule,PageHeader,MatButtonModule,DatePipe,RouterLink,FeedbackState,Paginator,SessionStatus],providers:[PersonalSecurityStore],templateUrl:'./personal-sessions.html',styleUrl:'./personal-sessions.scss'})
export class PersonalSessions {
 private readonly store=inject(PersonalSecurityStore);
 private readonly requests=new BehaviorSubject<PageQuery>(DEFAULT_PAGE);
 readonly state=toSignal(this.requests.pipe(switchMap(q=>this.store.sessions(q))),{initialValue:{page:{items:[],total:0},query:DEFAULT_PAGE,loading:true,error:false}});
 paginate(e:PageEvent){if(PAGE_SIZES.includes(e.pageSize as PageSize)&&Number.isSafeInteger(e.pageIndex)&&e.pageIndex>=0&&e.pageIndex*e.pageSize<=100000)this.requests.next({pageIndex:e.pageSize===this.requests.value.pageSize?e.pageIndex:0,pageSize:e.pageSize as PageSize});}
 private readonly api=inject(PersonalSecurityApi);
 private readonly session=inject(SessionStore);
 private readonly router=inject(Router);
 private readonly dialogs=inject(DialogService);
 private readonly notifications=inject(NotificationService);
 private readonly destroy=inject(DestroyRef);
 readonly current=toSignal(this.api.current().pipe(catchError(()=>of(null))),{initialValue:null});
 readonly busy=signal(false);
 revokeAll(){
 
 const current=this.current();
 if(this.busy()||!current?.sessionId)return;
 this.busy.set(true);
 this.dialogs.confirm({title:'Revoke all workspace sessions',message:'All sessions in this workspace will be revoked, including this one. You will need to sign in again.',confirmLabel:'Revoke'}).pipe(
 filter(result=>!!result),
 switchMap(()=>defer(()=>this.api.revokeAll())),
 takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))
 ).subscribe({next:()=>{this.notifications.success('Session revocation completed.');this.session.clear();void this.router.navigate(['/login'],{replaceUrl:true});},error:()=>this.notifications.error('Unable to revoke sessions.')});
 }
 retry(){this.requests.next(this.requests.value);}
}
