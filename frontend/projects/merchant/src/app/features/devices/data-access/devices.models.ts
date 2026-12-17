import { PageQuery } from 'shared-core';
export interface DeviceItem { id:string; user_id:string; display_name:string; created_at:string; last_seen_at:string; blocked_at:string|null; block_reason:string|null; }
export interface DeviceQuery extends PageQuery { userId?:string; }
