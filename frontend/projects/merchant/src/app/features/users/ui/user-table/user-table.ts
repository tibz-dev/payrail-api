import { Component,input,output,computed } from '@angular/core';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { MembershipStatus } from '../membership-status/membership-status';
import { UserItem } from '../../data-access/users.models';
@Component({selector:'payrail-user-table',imports:[RouterLink,MatTableModule,MatCheckboxModule,MembershipStatus],templateUrl:'./user-table.html',styleUrl:'./user-table.scss'})
export class UserTable { readonly items=input.required<UserItem[]>(); readonly selectable=input(false); readonly busy=input(false); readonly selected=input<string[]>([]); readonly currentUser=input<string|undefined>(); readonly selectionChange=output<string[]>(); readonly columns=computed(()=>this.selectable()?['select','email','access','status']:['email','access','status']); eligible(user:UserItem){return !user.owner&&user.userId!==this.currentUser();} readonly eligibleIds=computed(()=>this.items().filter(u=>this.eligible(u)).map(u=>u.userId)); readonly allSelected=computed(()=>this.eligibleIds().length>0&&this.eligibleIds().every(id=>this.selected().includes(id))); toggleAll(checked:boolean){if(this.busy()||!this.selectable())return;this.selectionChange.emit(checked?this.eligibleIds():[]);} toggle(id:string,checked:boolean){if(this.busy()||!this.selectable()||!this.eligibleIds().includes(id))return;this.selectionChange.emit(checked?[...new Set([...this.selected(),id])]:this.selected().filter(x=>x!==id));} }
