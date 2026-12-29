import { Component, computed, input } from '@angular/core';
import { groupPermissions } from '../../data-access/role-policy';
@Component({selector:'payrail-permission-list',templateUrl:'./permission-list.html',styleUrl:'./permission-list.scss'})
export class PermissionList {
  readonly permissions=input.required<readonly string[]>();
  readonly groups=computed(()=>groupPermissions(this.permissions()));
}
