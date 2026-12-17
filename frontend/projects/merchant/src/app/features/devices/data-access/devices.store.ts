import { Injectable,inject,signal,DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject,switchMap,tap,map,catchError,of,defer } from 'rxjs';
import { DEFAULT_PAGE,CountedPage } from 'shared-core';
import { DeviceItem,DeviceQuery } from './devices.models';
import { DevicesApi } from './devices.api';
@Injectable()
export class DevicesStore {
 private readonly api=inject(DevicesApi);
 private readonly requests=new BehaviorSubject<DeviceQuery>({...DEFAULT_PAGE});
 readonly query=signal(this.requests.value);
 readonly page=signal<CountedPage<DeviceItem>>({items:[],total:0});
 readonly loading=signal(true);
 readonly error=signal(false);
 constructor(){this.requests.pipe(tap(q=>{this.query.set(q);this.loading.set(true);this.error.set(false);}),switchMap(q=>defer(()=>this.api.list(q)).pipe(map(page=>({page,failed:false})),catchError(()=>of({page:{items:[],total:0},failed:true})))),takeUntilDestroyed(inject(DestroyRef))).subscribe(({page,failed})=>{this.page.set(page);this.error.set(failed);this.loading.set(false);});}
 update(patch:Partial<DeviceQuery>){this.requests.next({...this.requests.value,...patch});}
 retry(){this.requests.next(this.requests.value);}
}
