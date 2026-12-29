import { Component,inject,signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormBuilder,ReactiveFormsModule,Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { PageEvent } from '@angular/material/paginator';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject,switchMap } from 'rxjs';
import { DEFAULT_PAGE,PAGE_SIZES,PageSize } from 'shared-core';
import { FeedbackState,Paginator,PageHeader } from 'shared-ui';
import { AuditQuery } from '../../data-access/audit.api';
import { AuditStore } from '../../data-access/audit.store';
import { AuditTable } from '../../ui/audit-table/audit-table';
const filters={eventType:'',actorUserId:'',targetUserId:'',from:'',to:''};
const initial:AuditQuery={...DEFAULT_PAGE,...filters};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
@Component({selector:'payrail-audit-list',imports:[DecimalPipe,ReactiveFormsModule,MatButtonModule,MatCardModule,MatIconModule,MatFormFieldModule,MatInputModule,FeedbackState,Paginator,PageHeader,AuditTable],providers:[AuditStore],templateUrl:'./audit-list.html',styleUrl:'./audit-list.scss'})
export class AuditList {
 private readonly store=inject(AuditStore);
 private readonly requests=new BehaviorSubject(initial);
 readonly form=inject(FormBuilder).nonNullable.group({eventType:['',Validators.maxLength(120)],actorUserId:['',Validators.pattern(uuid)],targetUserId:['',Validators.pattern(uuid)],from:[''],to:['']});
 readonly error=signal('');
 readonly state=toSignal(this.requests.pipe(switchMap(q=>this.store.list(q))),{initialValue:{page:{items:[],total:0},query:initial,loading:true,error:false}});
 apply(){this.error.set('');this.form.markAllAsTouched();if(this.form.invalid){this.error.set('Enter valid user UUIDs and an event type of at most 120 characters.');return;}const v=this.form.getRawValue();const from=v.from?new Date(v.from):null,to=v.to?new Date(v.to):null;if((from&&!Number.isFinite(from.getTime()))||(to&&!Number.isFinite(to.getTime()))||(from&&to&&from>=to)){this.error.set('Enter a valid date range.');return;}this.requests.next({...this.requests.value,...v,eventType:v.eventType.trim(),from:from?.toISOString()??'',to:to?.toISOString()??'',pageIndex:0});}
 clear(){this.form.reset(filters);this.apply();}
 paginate(e:PageEvent){if(PAGE_SIZES.includes(e.pageSize as PageSize)&&Number.isSafeInteger(e.pageIndex)&&e.pageIndex>=0&&e.pageIndex*e.pageSize<=100000)this.requests.next({...this.requests.value,pageIndex:e.pageSize===this.requests.value.pageSize?e.pageIndex:0,pageSize:e.pageSize as PageSize});}
 retry(){this.requests.next(this.requests.value);}
}
