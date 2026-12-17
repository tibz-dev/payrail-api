import { Injectable,inject } from '@angular/core';
import { defer,map,catchError,of,startWith } from 'rxjs';
import { AuditApi,AuditQuery } from './audit.api';
@Injectable()
export class AuditStore {
 private readonly api=inject(AuditApi);
 list(query:AuditQuery){return defer(()=>this.api.list(query)).pipe(map(page=>({page,query,loading:false,error:false})),catchError(()=>of({page:{items:[],total:0},query,loading:false,error:true})),startWith({page:{items:[],total:0},query,loading:true,error:false}));}
 details(id:string){return defer(()=>this.api.details(id)).pipe(map(item=>({item,loading:false,error:false})),catchError(()=>of({item:null,loading:false,error:true})),startWith({item:null,loading:true,error:false}));}
}
