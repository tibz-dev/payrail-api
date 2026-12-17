import { Injectable,inject } from '@angular/core';
import { ApiService,CountedPage,PageQuery,offsetParams } from 'shared-core';
export interface PersonalDevice {id:string;display_name:string;created_at:string;last_seen_at:string;blocked_at:string|null;}
export interface PersonalSession {id:string;device_id:string;display_name:string;created_at:string;expires_at:string;revoked_at:string|null;status:'UNEXPIRED'|'EXPIRED'|'REVOKED'|'INVALIDATED';}
@Injectable({providedIn:'root'})
export class PersonalSecurityApi {
 private readonly api=inject(ApiService);
 current(){return this.api.get<{sessionId:string|null}>('/api/v1/users/me/sessions/current');}
 revoke(id:string){return this.api.delete<void>('/api/v1/users/me/sessions/'+id);}
 revokeAll(){return this.api.post<{affected:number}>('/api/v1/users/me/sessions/revoke-all',{});}
 devices(q:PageQuery){return this.api.get<CountedPage<PersonalDevice>>('/api/v1/users/me/devices/page',offsetParams(q));}
 sessions(q:PageQuery){return this.api.get<CountedPage<PersonalSession>>('/api/v1/users/me/sessions/page',offsetParams(q));}
 device(id:string){return this.api.get<PersonalDevice>('/api/v1/users/me/devices/'+id);}
 session(id:string){return this.api.get<PersonalSession>('/api/v1/users/me/sessions/'+id);}
}
