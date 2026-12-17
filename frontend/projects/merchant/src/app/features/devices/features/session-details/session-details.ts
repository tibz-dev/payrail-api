import { Component,inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject,combineLatest,map,switchMap } from 'rxjs';
import { FeedbackState } from 'shared-ui';
import { DeviceSessionsStore } from '../../data-access/device-sessions.store';
import { SessionStatus } from '../../ui/session-status/session-status';
@Component({selector:'payrail-session-details',imports:[DatePipe,RouterLink,FeedbackState,SessionStatus],providers:[DeviceSessionsStore],templateUrl:'./session-details.html',styleUrl:'./session-details.scss'})
export class SessionDetails {
 private readonly store=inject(DeviceSessionsStore);
 private readonly route=inject(ActivatedRoute);
 private readonly refresh=new BehaviorSubject(0);
 readonly id=toSignal(this.route.paramMap.pipe(map(p=>p.get('id')??'')),{initialValue:''});
 readonly state=toSignal(combineLatest([this.route.paramMap,this.refresh]).pipe(switchMap(([p])=>this.store.details(p.get('id')??'',p.get('sessionId')??''))),{initialValue:{item:null,loading:true,error:false}});
 retry(){this.refresh.next(this.refresh.value+1);}
}
