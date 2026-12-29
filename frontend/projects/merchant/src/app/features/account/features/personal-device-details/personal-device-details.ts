import { DeviceStatus } from '../../../devices/ui/device-status/device-status';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Component,inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject,combineLatest,switchMap } from 'rxjs';
import {FeedbackState,PageHeader} from 'shared-ui';
import { PersonalSecurityStore } from '../../data-access/personal-security.store';

@Component({selector:'payrail-personal-device-details',imports:[MatCardModule,MatIconModule,PageHeader,MatButtonModule,DeviceStatus,DatePipe,RouterLink,FeedbackState],providers:[PersonalSecurityStore],templateUrl:'./personal-device-details.html',styleUrl:'./personal-device-details.scss'})
export class PersonalDeviceDetails {
 private readonly store=inject(PersonalSecurityStore);
 private readonly refresh=new BehaviorSubject(0);
 readonly state=toSignal(combineLatest([inject(ActivatedRoute).paramMap,this.refresh]).pipe(switchMap(([p])=>this.store.device(p.get('id')??''))),{initialValue:{item:null,loading:true,error:false}});
 retry(){this.refresh.next(this.refresh.value+1);}
}
