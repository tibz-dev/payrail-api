import { Injectable, inject } from '@angular/core';
import { ApiService } from 'shared-core';

export interface RoleSummary { id: string; name: string; system_role: boolean; }
export interface RoleDetail extends RoleSummary { permissions: string[]; }
export interface RoleRequest { name: string; permissions: string[]; }

@Injectable({providedIn:'root'})
export class RolesApi {
  private readonly api=inject(ApiService);
  private readonly endpoint='/api/v1/merchant/roles';
  list(){return this.api.get<RoleSummary[]>(this.endpoint);}
  permissions(){return this.api.get<string[]>(this.endpoint+'/permissions');}
  detail(id:string){return this.api.get<RoleDetail>(this.endpoint+'/'+id);}
  create(request:RoleRequest){return this.api.post<{id:string}>(this.endpoint,request);}
  edit(id:string,request:RoleRequest){return this.api.patch<void>(this.endpoint+'/'+id,request);}
  remove(id:string){return this.api.delete<void>(this.endpoint+'/'+id);}
}
