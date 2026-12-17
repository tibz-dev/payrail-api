import { PageQuery } from 'shared-core';
export interface UserItem { userId:string; email:string; status:'ACTIVE'|'DISABLED'; owner:boolean; restricted:boolean; activationRequired:boolean; }
export interface UserDetails { user:UserItem; roles:string[]; }
export interface UserQuery extends PageQuery { search:string; status:''|'ACTIVE'|'DISABLED'; restriction:'all'|'restricted'|'unrestricted'; }
