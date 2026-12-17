import { Component,inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject,combineLatest,switchMap } from 'rxjs';
import { FeedbackState } from 'shared-ui';
import { DeviceDetailsStore } from '../../data-access/device-details.store';
@Component({selector:'payrail-device-details',imports:[DatePipe,RouterLink,FeedbackState],providers:[DeviceDetailsStore],templateUrl:'./device-details.html',styleUrl:'./device-details.scss'})
export class DeviceDetails {
 private readonly store=inject(DeviceDetailsStore);
 private readonly refresh=new BehaviorSubject(0);
 readonly state=toSignal(combineLatest([inject(ActivatedRoute).paramMap,this.refresh]).pipe(switchMap(([p])=>this.store.load(p.get('id')??''))),{initialValue:{item:null,loading:true,error:false}});
 retry(){this.refresh.next(this.refresh.value+1);}
}
