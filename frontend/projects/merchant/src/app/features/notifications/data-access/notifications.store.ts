import { Injectable,inject } from '@angular/core';
import { defer,map,catchError,of,startWith,Subject,merge,timer,switchMap,shareReplay } from 'rxjs';
import { NotificationsApi,NoticeQuery } from './notifications.api';
@Injectable({providedIn:'root'})
export class NotificationCounter {
 private readonly api=inject(NotificationsApi);
 private readonly refresh=new Subject<void>();
 readonly count$=merge(timer(0,60000),this.refresh).pipe(switchMap(()=>defer(()=>this.api.count()).pipe(map(r=>r.count),catchError(()=>of(null)))),shareReplay({bufferSize:1,refCount:true}));
 update(){this.refresh.next();}
}
@Injectable()
export class NotificationsStore {
 private readonly api=inject(NotificationsApi);
 list(query:NoticeQuery){return defer(()=>this.api.list(query)).pipe(map(page=>({page,query,loading:false,error:false})),catchError(()=>of({page:{items:[],total:0},query,loading:false,error:true})),startWith({page:{items:[],total:0},query,loading:true,error:false}));}
 details(id:string){return defer(()=>this.api.details(id)).pipe(map(item=>({item,loading:false,error:false})),catchError(()=>of({item:null,loading:false,error:true})),startWith({item:null,loading:true,error:false}));}
}
