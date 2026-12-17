import { Component,inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject,switchMap } from 'rxjs';
import { DEFAULT_PAGE,PAGE_SIZES,PageSize,PageQuery } from 'shared-core';
import { PageEvent } from '@angular/material/paginator';
import { FeedbackState,Paginator } from 'shared-ui';
import { PersonalSecurityStore } from '../../data-access/personal-security.store';
import { SessionStatus } from '../../../devices/ui/session-status/session-status';
@Component({selector:'payrail-personal-sessions',imports:[DatePipe,RouterLink,FeedbackState,Paginator,SessionStatus],providers:[PersonalSecurityStore],templateUrl:'./personal-sessions.html',styleUrl:'./personal-sessions.scss'})
export class PersonalSessions {
 private readonly store=inject(PersonalSecurityStore);
 private readonly requests=new BehaviorSubject<PageQuery>(DEFAULT_PAGE);
 readonly state=toSignal(this.requests.pipe(switchMap(q=>this.store.sessions(q))),{initialValue:{page:{items:[],total:0},query:DEFAULT_PAGE,loading:true,error:false}});
 paginate(e:PageEvent){if(PAGE_SIZES.includes(e.pageSize as PageSize)&&Number.isSafeInteger(e.pageIndex)&&e.pageIndex>=0&&e.pageIndex*e.pageSize<=100000)this.requests.next({pageIndex:e.pageSize===this.requests.value.pageSize?e.pageIndex:0,pageSize:e.pageSize as PageSize});}
 retry(){this.requests.next(this.requests.value);}
}
