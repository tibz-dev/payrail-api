import { Component,inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject,combineLatest,switchMap } from 'rxjs';
import { FeedbackState } from 'shared-ui';
import { AuditStore } from '../../data-access/audit.store';
@Component({selector:'payrail-audit-details',imports:[DatePipe,RouterLink,FeedbackState],providers:[AuditStore],templateUrl:'./audit-details.html',styleUrl:'./audit-details.scss'})
export class AuditDetails {
 private readonly store=inject(AuditStore);
 private readonly refresh=new BehaviorSubject(0);
 readonly state=toSignal(combineLatest([inject(ActivatedRoute).paramMap,this.refresh]).pipe(switchMap(([p])=>this.store.details(p.get('id')??''))),{initialValue:{item:null,loading:true,error:false}});
 retry(){this.refresh.next(this.refresh.value+1);}
}
