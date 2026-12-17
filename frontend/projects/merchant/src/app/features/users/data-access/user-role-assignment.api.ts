import { Injectable,inject } from '@angular/core';
import { ApiService } from 'shared-core';
import { UserInvitationApi } from './user-invitation.api';
@Injectable({providedIn:'root'})
export class UserRoleAssignmentApi {
 private readonly api=inject(ApiService);
 private readonly invitations=inject(UserInvitationApi);
 roles(){return this.invitations.roles();}
 assign(userIds:string[],roleId:string){return this.api.post<{affected:number}>('/api/v1/merchant/roles/assign',{userIds,roleId});}
}
