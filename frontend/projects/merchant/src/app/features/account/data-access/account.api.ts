import { Injectable,inject } from '@angular/core';
import { ApiService } from 'shared-core';
@Injectable({providedIn:'root'})
export class AccountApi {
 private readonly api=inject(ApiService);
 changePassword(currentPassword:string,newPassword:string){return this.api.post<void>('/api/v1/users/me/change-password',{currentPassword,newPassword});}
}
