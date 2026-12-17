import { Injectable,inject } from '@angular/core';
import { ApiService } from 'shared-core';
@Injectable({providedIn:'root'})
export class DeviceActionsApi {
 private readonly api=inject(ApiService);
 block(id:string,reason:string){return this.api.post<void>('/api/v1/merchant/devices/'+id+'/block',{reason});}
 restore(id:string){return this.api.post<void>('/api/v1/merchant/devices/'+id+'/unblock',{});}
}
