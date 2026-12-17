import { Component,inject,signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { toSignal,toObservable } from '@angular/core/rxjs-interop';
import { combineLatest,map,switchMap } from 'rxjs';
import { DEFAULT_PAGE,PAGE_SIZES,PageSize,PageQuery } from 'shared-core';
import { PageEvent } from '@angular/material/paginator';
import { FeedbackState,Paginator } from 'shared-ui';
import { DeviceSessionsStore } from '../../data-access/device-sessions.store';
import { SessionStatus } from '../../ui/session-status/session-status';
@Component({selector:'payrail-device-sessions',imports:[DatePipe,RouterLink,FeedbackState,Paginator,SessionStatus],providers:[DeviceSessionsStore],templateUrl:'./device-sessions.html',styleUrl:'./device-sessions.scss'})
export class DeviceSessions {
 private readonly store=inject(DeviceSessionsStore);
 private readonly route=inject(ActivatedRoute);
 readonly id=toSignal(this.route.paramMap.pipe(map(p=>p.get('id')??'')),{initialValue:''});
 private readonly selection=signal<{id:string;query:PageQuery}>({id:'',query:DEFAULT_PAGE});
 readonly state=toSignal(combineLatest([this.route.paramMap,toObservable(this.selection)]).pipe(switchMap(([p,s])=>{const id=p.get('id')??'';return this.store.list(id,s.id===id?s.query:DEFAULT_PAGE);})),{initialValue:{page:{items:[],total:0},query:DEFAULT_PAGE,loading:true,error:false}});
 paginate(e:PageEvent){if(PAGE_SIZES.includes(e.pageSize as PageSize)&&Number.isSafeInteger(e.pageIndex)&&e.pageIndex>=0&&e.pageIndex*e.pageSize<=100000)this.selection.set({id:this.id(),query:{pageIndex:e.pageSize===this.state().query.pageSize?e.pageIndex:0,pageSize:e.pageSize as PageSize}});}
 retry(){this.selection.set({id:this.id(),query:{...this.state().query}});}
}
