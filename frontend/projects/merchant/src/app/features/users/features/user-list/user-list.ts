import { DecimalPipe } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { SessionStore } from 'shared-core';
import { Component,inject,DestroyRef,signal,computed } from '@angular/core';
import { FormControl,ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { PageEvent } from '@angular/material/paginator';
import { debounceTime,distinctUntilChanged,filter,switchMap,finalize,defer } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PAGE_SIZES,PageSize } from 'shared-core';
import { Paginator,FeedbackState,DialogService,NotificationService,PageHeader } from 'shared-ui';
import { UsersStore } from '../../data-access/users.store';
import { UserTable } from '../../ui/user-table/user-table';
import { UserBulkActions } from '../../ui/user-bulk-actions/user-bulk-actions';
import { UserBulkApi,BulkAction } from '../../data-access/user-bulk.api';
import { UserRoleAssignment } from '../user-role-assignment/user-role-assignment';
@Component({selector:'payrail-user-list',imports:[DecimalPipe,MatButtonModule,MatCardModule,MatIconModule,PageHeader,RouterLink,ReactiveFormsModule,MatFormFieldModule,MatInputModule,MatSelectModule,Paginator,FeedbackState,UserTable,UserBulkActions,UserRoleAssignment],providers:[UsersStore],templateUrl:'./user-list.html',styleUrl:'./user-list.scss'})
export class UserList {
 readonly session=inject(SessionStore);
 readonly store=inject(UsersStore);
 private readonly bulk=inject(UserBulkApi);
 private readonly dialogs=inject(DialogService);
 private readonly notifications=inject(NotificationService);
 private readonly destroy=inject(DestroyRef);
 readonly roleBusy=signal(false);
 readonly selected=signal<string[]>([]);
 readonly busy=signal(false);
 readonly locked=computed(()=>this.busy()||this.roleBusy());
 canManage(){return this.session.hasPermission('team.manage')&&this.session.hasPermission('merchant.manage');}
 select(ids:string[]){if(this.busy()||this.roleBusy()||!this.canManage())return;const eligible=this.store.page().items.filter(u=>!u.owner&&u.userId!==this.session.profile()?.userId).map(u=>u.userId);this.selected.set([...new Set(ids)].filter(id=>eligible.includes(id)));}
 execute(action:BulkAction){if(this.locked()||!this.canManage()||this.store.loading()||this.store.error())return;const ids=[...this.selected()];if(!ids.length||ids.length>100)return;this.busy.set(true);const title=action==='block'?'Block selected users':'Remove selected memberships';this.dialogs.confirm({title,message:title+' ('+ids.length+')? Active workspace sessions will be revoked.',requireReason:true,confirmLabel:title}).pipe(filter(result=>!!result&&this.canManage()&&!!result.reason?.trim()&&ids.every(id=>this.selected().includes(id))),switchMap(result=>defer(()=>this.bulk.execute(action,ids,result?.reason??''))),takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))).subscribe({next:r=>{this.selected.set([]);this.notifications.success(r.affected+' memberships updated.');this.store.update({pageIndex:0});},error:()=>this.notifications.error('Unable to complete bulk action.')});}
 refresh(){if(this.locked())return;this.selected.set([]);this.store.retry();}
 clearFilters(){if(this.locked())return;this.selected.set([]);this.search.setValue('');this.store.update({search:'',status:'',restriction:'all',pageIndex:0});}
 roleChanged(){this.selected.set([]);this.store.retry();}
 readonly search=new FormControl('',{nonNullable:true});
 constructor(){this.search.valueChanges.pipe(debounceTime(300),distinctUntilChanged(),takeUntilDestroyed(inject(DestroyRef))).subscribe(search=>{this.selected.set([]);if(search.slice(0,100)!==this.store.query().search||this.store.query().pageIndex!==0)this.store.update({search:search.slice(0,100),pageIndex:0});});}
 status(value:string){if(this.locked())return;this.selected.set([]);if(value===''||value==='ACTIVE'||value==='DISABLED')this.store.update({status:value,pageIndex:0});}
 restriction(value:string){if(this.locked())return;this.selected.set([]);if(value==='all'||value==='restricted'||value==='unrestricted')this.store.update({restriction:value,pageIndex:0});}
 paginate(event:PageEvent){if(this.locked())return;this.selected.set([]);if(PAGE_SIZES.includes(event.pageSize as PageSize)&&event.pageIndex*event.pageSize<=100000)this.store.update({pageSize:event.pageSize as PageSize,pageIndex:event.pageSize===this.store.query().pageSize?event.pageIndex:0});}
}
