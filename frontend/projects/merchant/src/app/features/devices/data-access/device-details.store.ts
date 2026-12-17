import { Injectable,inject } from '@angular/core';
import { defer,map,catchError,of,startWith } from 'rxjs';
import { DevicesApi } from './devices.api';
@Injectable()
export class DeviceDetailsStore {
 private readonly api=inject(DevicesApi);
 load(id:string){return defer(()=>this.api.details(id)).pipe(map(item=>({item,loading:false,error:false})),catchError(()=>of({item:null,loading:false,error:true})),startWith({item:null,loading:true,error:false}));}
}
