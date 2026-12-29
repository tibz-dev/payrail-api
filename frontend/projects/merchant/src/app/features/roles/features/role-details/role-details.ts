import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed,toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { BehaviorSubject,combineLatest,defer,filter,finalize,switchMap } from 'rxjs';
import { ApiError,SessionStore } from 'shared-core';
import { DialogService,FeedbackState,NotificationService,PageHeader } from 'shared-ui';
import { RolesStore } from '../../data-access/roles.store';
import { RolesApi } from '../../data-access/roles.api';
import { canManageRoles,isCustomRole } from '../../data-access/role-policy';
import { PermissionList } from '../../ui/permission-list/permission-list';

@Component({
  selector:'payrail-role-details',imports:[RouterLink,MatButtonModule,MatCardModule,MatIconModule,FeedbackState,PageHeader,PermissionList],
  providers:[RolesStore],templateUrl:'./role-details.html',styleUrl:'./role-details.scss',
})
export class RoleDetails {
  private readonly route=inject(ActivatedRoute);
  private readonly store=inject(RolesStore);
  private readonly api=inject(RolesApi);
  private readonly session=inject(SessionStore);
  private readonly router=inject(Router);
  private readonly dialogs=inject(DialogService);
  private readonly messages=inject(NotificationService);
  private readonly destroy=inject(DestroyRef);
  private readonly refreshes=new BehaviorSubject<void>(undefined);
  readonly state=toSignal(combineLatest([this.route.paramMap,this.refreshes]).pipe(switchMap(([params])=>this.store.detail(params.get('id')??''))),{initialValue:{data:null,loading:true,error:false}});
  readonly busy=signal(false);
  readonly error=signal('');
  readonly manageable=computed(()=>{const item=this.state().data;return !!item&&!this.state().loading&&!this.state().error&&isCustomRole(item)&&canManageRoles(this.session);});
  readonly isCustom=isCustomRole;
  refresh(){this.error.set('');this.refreshes.next();}
  remove(){
    const item=this.state().data,workspace=this.session.profile()?.workspace.merchantRef;
    if(!item||!workspace||!this.manageable()||this.busy())return;
    this.error.set('');this.busy.set(true);
    this.dialogs.confirm({title:'Delete custom role',message:'Delete '+item.name+'? The role must not be assigned to any members or have invitation history.',confirmLabel:'Delete role'}).pipe(
      filter(result=>!!result&&this.manageable()&&this.state().data?.id===item.id&&this.session.profile()?.workspace.merchantRef===workspace),
      switchMap(()=>defer(()=>this.api.remove(item.id))),
      takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false)),
    ).subscribe({next:()=>{this.messages.success('Role deleted.');void this.router.navigate(['/roles']);},error:(error:unknown)=>this.error.set(error instanceof ApiError&&error.status===409?'This role still has members or invitation history. Reassign members where applicable; roles with invitation history cannot be deleted.':'Unable to delete this role. Refresh and try again.')});
  }
}
