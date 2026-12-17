import { Injectable,inject } from '@angular/core';
import { defer,map,catchError,of,startWith } from 'rxjs';
import { PageQuery } from 'shared-core';
import { DeviceSessionsApi } from './device-sessions.api';
@Injectable()
export class DeviceSessionsStore {
 private readonly api=inject(DeviceSessionsApi);
 list(id:string,q:PageQuery){return defer(()=>this.api.list(id,q)).pipe(map(page=>({page,query:q,loading:false,error:false})),catchError(()=>of({page:{items:[],total:0},query:q,loading:false,error:true})),startWith({page:{items:[],total:0},query:q,loading:true,error:false}));}
 details(id:string,sid:string){return defer(()=>this.api.details(id,sid)).pipe(map(item=>({item,loading:false,error:false})),catchError(()=>of({item:null,loading:false,error:true})),startWith({item:null,loading:true,error:false}));}
}
