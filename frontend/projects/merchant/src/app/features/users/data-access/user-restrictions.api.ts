import { Injectable,inject } from '@angular/core';
import { ApiService,PageQuery,CountedPage,offsetParams } from 'shared-core';
export interface Restriction { id:string; kind:'BLOCK'|'BAN'; reason:string; createdAt:string; expiresAt:string|null; revokedAt:string|null; revokedBy:string|null; actorUserId:string; status:'ACTIVE'|'EXPIRED'|'REVOKED'; }
@Injectable({providedIn:'root'})
export class UserRestrictionsApi {
 private readonly api=inject(ApiService);
 list(id:string,q:PageQuery){return this.api.get<CountedPage<Restriction>>('/api/v1/merchant/users/'+id+'/restrictions',offsetParams(q));}
}
