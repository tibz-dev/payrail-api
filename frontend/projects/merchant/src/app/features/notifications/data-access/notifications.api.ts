import { Injectable,inject } from '@angular/core';
import { ApiService,PageQuery,CountedPage,offsetParams } from 'shared-core';
export interface Notice {id:string;event_type:string;title:string;message:string;created_at:string;read_at:string|null;}
export interface NoticeQuery extends PageQuery {unreadOnly:boolean;}
@Injectable({providedIn:'root'})
export class NotificationsApi {
 private readonly api=inject(ApiService);
 list(q:NoticeQuery){return this.api.get<CountedPage<Notice>>('/api/v1/notifications/page',offsetParams(q).set('unreadOnly',String(q.unreadOnly)));}
 details(id:string){return this.api.get<Notice>('/api/v1/notifications/'+id);}
 count(){return this.api.get<{count:number}>('/api/v1/notifications/unread-count');}
 read(id:string){return this.api.patch<void>('/api/v1/notifications/'+id+'/read',{});}
 readAll(){return this.api.post<{affected:number}>('/api/v1/notifications/read-all',{});}
}
