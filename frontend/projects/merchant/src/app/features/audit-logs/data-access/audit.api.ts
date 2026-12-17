import { Injectable,inject } from '@angular/core';
import { ApiService,CountedPage,PageQuery,offsetParams } from 'shared-core';
export interface AuditEvent {id:string;actor_user_id:string|null;target_user_id:string|null;event_type:string;resource_type:string;resource_id:string|null;reason:string|null;created_at:string;}
export interface AuditQuery extends PageQuery {eventType:string;actorUserId:string;targetUserId:string;from:string;to:string;}
@Injectable({providedIn:'root'})
export class AuditApi {
 private readonly api=inject(ApiService);
 list(q:AuditQuery){let params=offsetParams(q);for(const key of ['eventType','actorUserId','targetUserId','from','to'] as const){if(q[key])params=params.set(key,q[key]);}return this.api.get<CountedPage<AuditEvent>>('/api/v1/merchant/audit-logs/page',params);}
 details(id:string){return this.api.get<AuditEvent>('/api/v1/merchant/audit-logs/'+id);}
}
