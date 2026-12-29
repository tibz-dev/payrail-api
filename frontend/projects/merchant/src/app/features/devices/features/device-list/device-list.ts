import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DecimalPipe } from '@angular/common';
import { Component,inject,DestroyRef } from '@angular/core';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PageEvent } from '@angular/material/paginator';
import { PAGE_SIZES,PageSize } from 'shared-core';
import { Paginator,FeedbackState,PageHeader } from 'shared-ui';
import { DevicesStore } from '../../data-access/devices.store';
import { DeviceTable } from '../../ui/device-table/device-table';
@Component({selector:'payrail-device-list',imports:[DecimalPipe,MatButtonModule,MatCardModule,MatIconModule,PageHeader,RouterLink,Paginator,FeedbackState,DeviceTable],providers:[DevicesStore],templateUrl:'./device-list.html',styleUrl:'./device-list.scss'})
export class DeviceList {
 readonly store=inject(DevicesStore);
 constructor(){inject(ActivatedRoute).queryParamMap.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe(p=>{const id=p.get('userId');this.store.update({userId:id&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)?id:undefined,pageIndex:0});});}
 paginate(e:PageEvent){if(PAGE_SIZES.includes(e.pageSize as PageSize)&&Number.isSafeInteger(e.pageIndex)&&e.pageIndex>=0&&e.pageIndex*e.pageSize<=100000)this.store.update({pageSize:e.pageSize as PageSize,pageIndex:e.pageSize===this.store.query().pageSize?e.pageIndex:0});}
}
