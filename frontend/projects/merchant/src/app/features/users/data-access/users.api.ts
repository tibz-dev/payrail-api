import { Injectable, inject } from '@angular/core';
import { ApiService, CountedPage, offsetParams } from 'shared-core';
import { UserItem, UserDetails, UserQuery } from './users.models';
@Injectable({providedIn:'root'})
export class UsersApi {
  private readonly api=inject(ApiService);
  list(q:UserQuery) { return this.api.get<CountedPage<UserItem>>('/api/v1/merchant/users/page',offsetParams(q).set('search',q.search).set('status',q.status).set('restriction',q.restriction)); }
  details(id:string) { return this.api.get<UserDetails>('/api/v1/merchant/users/'+id); }
}
