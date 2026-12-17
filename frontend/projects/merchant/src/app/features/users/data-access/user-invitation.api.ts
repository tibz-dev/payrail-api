import { Injectable,inject } from '@angular/core';
import { ApiService } from 'shared-core';
import { map } from 'rxjs';
export interface InvitationRole { id:string; name:string; system_role:boolean; }
@Injectable({providedIn:'root'})
export class UserInvitationApi {
 private readonly api=inject(ApiService);
 roles(){return this.api.get<InvitationRole[]>('/api/v1/merchant/roles').pipe(map(roles=>roles.filter(r=>r.name!=='OWNER')));}
 invite(email:string,roleId:string){return this.api.post<{userId:string}>('/api/v1/merchant/users/invite',{email,roleId});}
}
