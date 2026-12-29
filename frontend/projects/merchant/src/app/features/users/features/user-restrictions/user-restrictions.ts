import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Component,inject,signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { toSignal,toObservable } from '@angular/core/rxjs-interop';
import { combineLatest,switchMap,defer,map,catchError,of,startWith } from 'rxjs';
import { DEFAULT_PAGE,PAGE_SIZES,PageSize,PageQuery } from 'shared-core';
import { PageEvent } from '@angular/material/paginator';
import { FeedbackState,Paginator,PageHeader } from 'shared-ui';
import { UserRestrictionsApi } from '../../data-access/user-restrictions.api';
@Component({selector:'payrail-user-restrictions',imports:[MatButtonModule,MatCardModule,MatIconModule,PageHeader,DatePipe,RouterLink,FeedbackState,Paginator],templateUrl:'./user-restrictions.html',styleUrl:'./user-restrictions.scss'})
export class UserRestrictions {
 private readonly api=inject(UserRestrictionsApi);
 private readonly route=inject(ActivatedRoute);
 readonly id=toSignal(this.route.paramMap.pipe(map(p=>p.get('id')??'')),{initialValue:''});
 readonly selection=signal<{id:string;query:PageQuery}>({id:'',query:DEFAULT_PAGE});
 readonly state=toSignal(combineLatest([this.route.paramMap,toObservable(this.selection)]).pipe(switchMap(([p,s])=>{const id=p.get('id')??'',query=s.id===id?s.query:DEFAULT_PAGE;return defer(()=>this.api.list(id,query)).pipe(map(page=>({page,query,loading:false,error:false})),catchError(()=>of({page:{items:[],total:0},query,loading:false,error:true})),startWith({page:{items:[],total:0},query,loading:true,error:false}));})),{initialValue:{page:{items:[],total:0},query:DEFAULT_PAGE,loading:true,error:false}});
 paginate(e:PageEvent){if(PAGE_SIZES.includes(e.pageSize as PageSize)&&e.pageIndex>=0&&e.pageIndex*e.pageSize<=100000)this.selection.set({id:this.id(),query:{pageIndex:e.pageSize===this.state().query.pageSize?e.pageIndex:0,pageSize:e.pageSize as PageSize}});}
 retry(){this.selection.set({id:this.id(),query:{...this.state().query}});}
}
