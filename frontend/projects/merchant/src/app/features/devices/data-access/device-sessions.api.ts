import { Injectable,inject } from '@angular/core';
import { ApiService,CountedPage,PageQuery,offsetParams } from 'shared-core';
export type SessionStatus='UNEXPIRED'|'EXPIRED'|'REVOKED'|'INVALIDATED';
export interface DeviceSession { id:string; device_id:string; user_id:string; created_at:string; expires_at:string; revoked_at:string|null; status:SessionStatus; }
@Injectable({providedIn:'root'})
export class DeviceSessionsApi {
 private readonly api=inject(ApiService);
 list(id:string,q:PageQuery){return this.api.get<CountedPage<DeviceSession>>('/api/v1/merchant/devices/'+id+'/sessions',offsetParams(q));}
 revoke(id:string,sessionId:string,reason:string){return this.api.post<void>('/api/v1/merchant/devices/'+id+'/sessions/'+sessionId+'/revoke',{reason});}
 details(id:string,sessionId:string){return this.api.get<DeviceSession>('/api/v1/merchant/devices/'+id+'/sessions/'+sessionId);}
}
