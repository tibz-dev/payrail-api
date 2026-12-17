import { Component,inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject,combineLatest,switchMap } from 'rxjs';
import { FeedbackState } from 'shared-ui';
import { PersonalSecurityStore } from '../../data-access/personal-security.store';
import { SessionStatus } from '../../../devices/ui/session-status/session-status';
@Component({selector:'payrail-personal-session-details',imports:[DatePipe,RouterLink,FeedbackState,SessionStatus],providers:[PersonalSecurityStore],templateUrl:'./personal-session-details.html',styleUrl:'./personal-session-details.scss'})
export class PersonalSessionDetails {
 private readonly store=inject(PersonalSecurityStore);
 private readonly refresh=new BehaviorSubject(0);
 readonly state=toSignal(combineLatest([inject(ActivatedRoute).paramMap,this.refresh]).pipe(switchMap(([p])=>this.store.session(p.get('id')??''))),{initialValue:{item:null,loading:true,error:false}});
 retry(){this.refresh.next(this.refresh.value+1);}
}
