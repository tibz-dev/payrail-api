import { RouterLink } from '@angular/router';
import { SessionStore } from 'shared-core';
import { Component,inject,DestroyRef } from '@angular/core';
import { FormControl,ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { PageEvent } from '@angular/material/paginator';
import { debounceTime,distinctUntilChanged } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PAGE_SIZES,PageSize } from 'shared-core';
import { Paginator,FeedbackState } from 'shared-ui';
import { UsersStore } from '../../data-access/users.store';
import { UserTable } from '../../ui/user-table/user-table';
@Component({selector:'payrail-user-list',imports:[RouterLink,ReactiveFormsModule,MatFormFieldModule,MatInputModule,MatSelectModule,Paginator,FeedbackState,UserTable],providers:[UsersStore],templateUrl:'./user-list.html',styleUrl:'./user-list.scss'})
export class UserList {
 readonly session=inject(SessionStore);
 readonly store=inject(UsersStore);
 readonly search=new FormControl('',{nonNullable:true});
 constructor(){this.search.valueChanges.pipe(debounceTime(300),distinctUntilChanged(),takeUntilDestroyed(inject(DestroyRef))).subscribe(search=>this.store.update({search:search.slice(0,100),pageIndex:0}));}
 status(value:string){if(value===''||value==='ACTIVE'||value==='DISABLED')this.store.update({status:value,pageIndex:0});}
 restriction(value:string){if(value==='all'||value==='restricted'||value==='unrestricted')this.store.update({restriction:value,pageIndex:0});}
 paginate(event:PageEvent){if(PAGE_SIZES.includes(event.pageSize as PageSize)&&event.pageIndex*event.pageSize<=100000)this.store.update({pageSize:event.pageSize as PageSize,pageIndex:event.pageSize===this.store.query().pageSize?event.pageIndex:0});}
}
