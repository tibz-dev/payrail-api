import { Injectable,inject } from '@angular/core';
import { ApiService } from 'shared-core';
export type BulkAction='block'|'remove';
@Injectable({providedIn:'root'})
export class UserBulkApi {
 private readonly api=inject(ApiService);
 execute(action:BulkAction,userIds:string[],reason:string){return this.api.post<{affected:number}>('/api/v1/merchant/users/'+(action==='block'?'bulk-block':'bulk-delete'),{userIds,reason});}
}
