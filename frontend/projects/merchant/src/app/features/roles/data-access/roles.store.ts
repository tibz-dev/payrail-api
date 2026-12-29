import { Injectable, inject } from '@angular/core';
import { catchError, defer, map, of, startWith, Observable, throwError } from 'rxjs';
import { RolesApi, RoleDetail, RoleSummary } from './roles.api';
import { ROLE_ID } from './role-policy';

export interface RoleState<T>{data:T;loading:boolean;error:boolean}
@Injectable()
export class RolesStore {
  private readonly api=inject(RolesApi);
  private read<T>(request:()=>Observable<T>,empty:T){
    return defer(request).pipe(
      map(data=>({data,loading:false,error:false})),
      catchError(()=>of({data:empty,loading:false,error:true})),
      startWith({data:empty,loading:true,error:false}),
    );
  }
  list(){return this.read<RoleSummary[]>(()=>this.api.list(),[]);}
  detail(id:string){
    return this.read<RoleDetail|null>(()=>ROLE_ID.test(id)?this.api.detail(id):throwError(()=>new Error('Invalid role identifier')),null);
  }
}
