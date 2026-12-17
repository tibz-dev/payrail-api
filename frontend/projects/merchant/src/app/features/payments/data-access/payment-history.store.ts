import { Injectable, inject } from '@angular/core';
import { catchError, map, of, startWith } from 'rxjs';
import { PageQuery } from 'shared-core';
import { PaymentHistoryApi } from './payment-history.api';
@Injectable()
export class PaymentHistoryStore {
  private readonly api = inject(PaymentHistoryApi);
  load(id:string, query:PageQuery) {
    return this.api.list(id,query).pipe(map(page=>({page,loading:false,error:false})),catchError(()=>of({page:{items:[],total:0},loading:false,error:true})),startWith({page:{items:[],total:0},loading:true,error:false}));
  }
}
