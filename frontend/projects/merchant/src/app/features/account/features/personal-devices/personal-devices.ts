import { DeviceStatus } from '../../../devices/ui/device-status/device-status';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Component,inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject,switchMap } from 'rxjs';
import { DEFAULT_PAGE,PAGE_SIZES,PageSize,PageQuery } from 'shared-core';
import { PageEvent } from '@angular/material/paginator';
import {FeedbackState,Paginator,PageHeader} from 'shared-ui';
import { PersonalSecurityStore } from '../../data-access/personal-security.store';

@Component({selector:'payrail-personal-devices',imports:[MatCardModule,MatIconModule,PageHeader,MatButtonModule,DeviceStatus,DatePipe,RouterLink,FeedbackState,Paginator],providers:[PersonalSecurityStore],templateUrl:'./personal-devices.html',styleUrl:'./personal-devices.scss'})
export class PersonalDevices {
 private readonly store=inject(PersonalSecurityStore);
 private readonly requests=new BehaviorSubject<PageQuery>(DEFAULT_PAGE);
 readonly state=toSignal(this.requests.pipe(switchMap(q=>this.store.devices(q))),{initialValue:{page:{items:[],total:0},query:DEFAULT_PAGE,loading:true,error:false}});
 paginate(e:PageEvent){if(PAGE_SIZES.includes(e.pageSize as PageSize)&&Number.isSafeInteger(e.pageIndex)&&e.pageIndex>=0&&e.pageIndex*e.pageSize<=100000)this.requests.next({pageIndex:e.pageSize===this.requests.value.pageSize?e.pageIndex:0,pageSize:e.pageSize as PageSize});}
 retry(){this.requests.next(this.requests.value);}
}
