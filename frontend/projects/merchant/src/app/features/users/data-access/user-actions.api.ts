import { Injectable,inject } from '@angular/core';
import { ApiService } from 'shared-core';
export type UserAction='block'|'ban'|'unblock'|'remove'|'request-password-reset';
@Injectable({providedIn:'root'})
export class UserActionsApi {
 private readonly api=inject(ApiService);
 execute(id:string,action:UserAction,reason:string,expiresAt?:string){
  const base='/api/v1/merchant/users';
  if(action==='remove')return this.api.post<unknown>(base+'/bulk-delete',{userIds:[id],reason});
  if(action==='request-password-reset')return this.api.post<unknown>(base+'/'+id+'/'+action,{});
  return this.api.post<unknown>(base+'/'+id+'/'+action,{reason,...(action==='block'&&expiresAt?{expiresAt}:{})});
 }
}
