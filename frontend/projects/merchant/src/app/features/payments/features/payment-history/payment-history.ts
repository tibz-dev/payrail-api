import { Component, inject, input, signal, computed } from '@angular/core';
import { DatePipe } from '@angular/common';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { switchMap } from 'rxjs';
import { PageEvent } from '@angular/material/paginator';
import { DEFAULT_PAGE, PAGE_SIZES, PageSize } from 'shared-core';
import { Paginator, FeedbackState } from 'shared-ui';
import { PaymentHistoryStore } from '../../data-access/payment-history.store';
import { PaymentStatusBadge } from '../../ui/payment-status/payment-status';
@Component({selector:'payrail-payment-history',imports:[DatePipe,Paginator,FeedbackState,PaymentStatusBadge],providers:[PaymentHistoryStore],templateUrl:'./payment-history.html',styleUrl:'./payment-history.scss'})
export class PaymentHistory {
  readonly paymentId = input.required<string>();
  private readonly store = inject(PaymentHistoryStore);
  private readonly selection = signal({id:'',query:DEFAULT_PAGE});
  private readonly request = computed(()=>{const id=this.paymentId(), selected=this.selection();return {id,query:selected.id===id?selected.query:DEFAULT_PAGE};});
  readonly query = computed(()=>this.request().query);
  readonly state = toSignal(toObservable(this.request).pipe(switchMap(({id,query})=>this.store.load(id,query))),{initialValue:{page:{items:[],total:0},loading:true,error:false}});
  paginate(event:PageEvent) {
    if (PAGE_SIZES.includes(event.pageSize as PageSize)) this.selection.set({id:this.paymentId(),query:{pageIndex:event.pageSize===this.query().pageSize?event.pageIndex:0,pageSize:event.pageSize as PageSize}});
  }
  retry() { this.selection.set({id:this.paymentId(),query:{...this.query()}}); }
}
