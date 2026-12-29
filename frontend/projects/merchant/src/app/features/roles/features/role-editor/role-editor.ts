import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ActivatedRoute,Router,RouterLink } from '@angular/router';
import { takeUntilDestroyed,toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { BehaviorSubject,catchError,combineLatest,defer,filter,finalize,forkJoin,map,of,startWith,switchMap,throwError } from 'rxjs';
import { SessionStore } from 'shared-core';
import { DialogService,FeedbackState,NotificationService,PageHeader } from 'shared-ui';
import { RoleDetail,RoleRequest,RolesApi } from '../../data-access/roles.api';
import { canManageRoles,isCustomRole,ROLE_ID,validRoleRequest } from '../../data-access/role-policy';
import { RoleForm } from '../../ui/role-form/role-form';

interface EditorState { role:RoleDetail|null;catalog:string[];loading:boolean;error:boolean }
const INITIAL:EditorState={role:null,catalog:[],loading:true,error:false};
@Component({
  selector:'payrail-role-editor',imports:[RouterLink,MatButtonModule,MatCardModule,MatIconModule,FeedbackState,PageHeader,RoleForm],
  templateUrl:'./role-editor.html',styleUrl:'./role-editor.scss',
})
export class RoleEditor {
  private readonly route=inject(ActivatedRoute);
  private readonly api=inject(RolesApi);
  private readonly session=inject(SessionStore);
  private readonly dialogs=inject(DialogService);
  private readonly messages=inject(NotificationService);
  private readonly router=inject(Router);
  private readonly destroy=inject(DestroyRef);
  private readonly refreshes=new BehaviorSubject<void>(undefined);
  readonly editing=this.route.snapshot.data['mode']==='edit';
  readonly state=toSignal(combineLatest([this.route.paramMap,this.refreshes]).pipe(
    switchMap(([params])=>defer(()=>{
      const id=params.get('id')??'';
      return forkJoin({catalog:this.api.permissions(),role:this.editing?(ROLE_ID.test(id)?this.api.detail(id):throwError(()=>new Error('Invalid role identifier'))):of(null)});
    }).pipe(map(({catalog,role}):EditorState=>({catalog,role,loading:false,error:false})),catchError(()=>of({...INITIAL,loading:false,error:true})),startWith(INITIAL))),
  ),{initialValue:INITIAL});
  readonly busy=signal(false);
  readonly error=signal('');
  readonly allowed=computed(()=>{const s=this.state();return canManageRoles(this.session)&&!s.loading&&!s.error&&(!this.editing||!!s.role&&isCustomRole(s.role));});
  refresh(){this.error.set('');this.refreshes.next();}
  save(request:RoleRequest){
    const state=this.state(),ref=this.session.profile()?.workspace.merchantRef,id=state.role?.id;
    if(!ref||!this.allowed()||this.busy()||!validRoleRequest(request,state.catalog))return;
    const payload={name:request.name,permissions:[...request.permissions]};
    this.busy.set(true);this.error.set('');
    this.dialogs.confirm({title:this.editing?'Update role':'Create custom role',message:this.editing?'Apply these permissions to '+state.role?.name+'? Assigned members will receive the updated permissions.':'Create '+payload.name+' with '+payload.permissions.length+' selected permissions?',confirmLabel:this.editing?'Save changes':'Create role'}).pipe(
      filter(result=>!!result&&this.allowed()&&this.session.profile()?.workspace.merchantRef===ref&&this.state().role?.id===id&&validRoleRequest(payload,this.state().catalog)),
      switchMap(()=>defer(()=>id?this.api.edit(id,payload).pipe(map(()=>({id}))):this.api.create(payload))),
      takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false)),
    ).subscribe({next:({id:createdId})=>{this.messages.success(this.editing?'Role updated.':'Role created.');void this.router.navigate(ROLE_ID.test(createdId)?['/roles',createdId]:['/roles']);},error:()=>this.error.set('Unable to save role. Check that its name is unique and the selected permissions are allowed.')});
  }
}
