import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { PageEvent } from '@angular/material/paginator';
import { BehaviorSubject, switchMap } from 'rxjs';
import { DEFAULT_PAGE, PAGE_SIZES, PageSize, SessionStore } from 'shared-core';
import { FeedbackState, PageHeader, Paginator } from 'shared-ui';
import { RolesStore } from '../../data-access/roles.store';
import { canManageRoles, isCustomRole } from '../../data-access/role-policy';

@Component({
  selector:'payrail-role-list',
  imports:[RouterLink,FormsModule,MatButtonModule,MatCardModule,MatIconModule,MatFormFieldModule,MatInputModule,FeedbackState,PageHeader,Paginator],
  providers:[RolesStore],templateUrl:'./role-list.html',styleUrl:'./role-list.scss',
})
export class RoleList {
  private readonly store=inject(RolesStore);
  private readonly session=inject(SessionStore);
  private readonly refreshes=new BehaviorSubject<void>(undefined);
  readonly state=toSignal(this.refreshes.pipe(switchMap(()=>this.store.list())),{initialValue:{data:[],loading:true,error:false}});
  readonly manage=computed(()=>canManageRoles(this.session));
  readonly search=signal('');
  readonly type=signal<'all'|'system'|'custom'>('all');
  readonly page=signal(DEFAULT_PAGE);
  readonly filtered=computed(()=>this.state().data.filter(role=>
    role.name.toLowerCase().includes(this.search().trim().toLowerCase())
    && (this.type()==='all'||(this.type()==='custom')===isCustomRole(role))));
  readonly items=computed(()=>{
    const {pageIndex,pageSize}=this.page();
    return this.filtered().slice(pageIndex*pageSize,(pageIndex+1)*pageSize);
  });
  readonly isCustom=isCustomRole;
  refresh(){this.page.update(q=>({...q,pageIndex:0}));this.refreshes.next();}
  setSearch(value:string){this.search.set(value);this.page.update(q=>({...q,pageIndex:0}));}
  setType(value:'all'|'system'|'custom'){this.type.set(value);this.page.update(q=>({...q,pageIndex:0}));}
  paginate(event:PageEvent){
    if(PAGE_SIZES.includes(event.pageSize as PageSize)&&Number.isSafeInteger(event.pageIndex)&&event.pageIndex>=0)
      this.page.set({pageIndex:event.pageSize===this.page().pageSize?event.pageIndex:0,pageSize:event.pageSize as PageSize});
  }
}
