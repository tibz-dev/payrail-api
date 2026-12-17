import { Injectable,inject } from '@angular/core';
import { ApiService,CountedPage,offsetParams } from 'shared-core';
import { DeviceItem,DeviceQuery } from './devices.models';
@Injectable({providedIn:'root'})
export class DevicesApi {
 private readonly api=inject(ApiService);
 list(q:DeviceQuery){const params=offsetParams(q);return this.api.get<CountedPage<DeviceItem>>('/api/v1/merchant/devices/page',q.userId?params.set('userId',q.userId):params);}
 details(id:string){return this.api.get<DeviceItem>('/api/v1/merchant/devices/'+id);}
}
