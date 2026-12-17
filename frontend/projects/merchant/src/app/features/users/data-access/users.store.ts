import { Injectable, inject, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, switchMap, tap, map, catchError, of, defer } from 'rxjs';
import { DEFAULT_PAGE, CountedPage } from 'shared-core';
import { UserItem, UserQuery } from './users.models';
import { UsersApi } from './users.api';
@Injectable()
export class UsersStore {
  private readonly api=inject(UsersApi);
  private readonly requests=new BehaviorSubject<UserQuery>({...DEFAULT_PAGE,search:'',status:'',restriction:'all'});
  readonly query=signal(this.requests.value);
  readonly page=signal<CountedPage<UserItem>>({items:[],total:0});
  readonly loading=signal(true);
  readonly error=signal(false);
  constructor(){
    this.requests.pipe(tap(q=>{this.query.set(q);this.loading.set(true);this.error.set(false);}),switchMap(q=>defer(()=>this.api.list(q)).pipe(map(page=>({page,failed:false})),catchError(()=>of({page:{items:[],total:0},failed:true})))),takeUntilDestroyed(inject(DestroyRef))).subscribe(({page,failed})=>{this.page.set(page);this.error.set(failed);this.loading.set(false);});
  }
  update(patch:Partial<UserQuery>){this.requests.next({...this.requests.value,...patch});}
  retry(){this.requests.next(this.requests.value);}
}
