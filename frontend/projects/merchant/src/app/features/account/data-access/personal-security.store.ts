import { Injectable,inject } from '@angular/core';
import { defer,map,catchError,of,startWith,Observable } from 'rxjs';
import { CountedPage,PageQuery } from 'shared-core';
import { PersonalSecurityApi } from './personal-security.api';
@Injectable()
export class PersonalSecurityStore {
 private readonly api=inject(PersonalSecurityApi);
 private page<T>(request:()=>Observable<CountedPage<T>>,query:PageQuery){return defer(request).pipe(map(page=>({page,query,loading:false,error:false})),catchError(()=>of({page:{items:[],total:0},query,loading:false,error:true})),startWith({page:{items:[],total:0},query,loading:true,error:false}));}
 private detail<T>(request:()=>Observable<T>){return defer(request).pipe(map(item=>({item,loading:false,error:false})),catchError(()=>of({item:null,loading:false,error:true})),startWith({item:null,loading:true,error:false}));}
 devices(q:PageQuery){return this.page(()=>this.api.devices(q),q);}
 sessions(q:PageQuery){return this.page(()=>this.api.sessions(q),q);}
 device(id:string){return this.detail(()=>this.api.device(id));}
 session(id:string){return this.detail(()=>this.api.session(id));}
}
