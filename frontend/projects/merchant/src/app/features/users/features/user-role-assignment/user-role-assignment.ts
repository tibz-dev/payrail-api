import { Component,inject,input,output,signal,DestroyRef } from '@angular/core';
import { FormControl,ReactiveFormsModule,Validators } from '@angular/forms';
import { MatSelectModule } from '@angular/material/select';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatButtonModule } from '@angular/material/button';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter,switchMap,finalize,defer } from 'rxjs';
import { SessionStore } from 'shared-core';
import { DialogService,NotificationService,FeedbackState } from 'shared-ui';
import { UserRoleAssignmentApi } from '../../data-access/user-role-assignment.api';
import { InvitationRole } from '../../data-access/user-invitation.api';
@Component({selector:'payrail-user-role-assignment',imports:[ReactiveFormsModule,MatSelectModule,MatFormFieldModule,MatButtonModule,FeedbackState],templateUrl:'./user-role-assignment.html',styleUrl:'./user-role-assignment.scss'})
export class UserRoleAssignment {
 readonly userIds=input.required<string[]>();
 readonly disabled=input(false);
 readonly changed=output<void>();
 readonly pending=output<boolean>();
 private readonly api=inject(UserRoleAssignmentApi);
 private readonly session=inject(SessionStore);
 private readonly dialogs=inject(DialogService);
 private readonly notifications=inject(NotificationService);
 private readonly destroy=inject(DestroyRef);
 readonly roles=signal<InvitationRole[]>([]);
 readonly role=new FormControl('',{nonNullable:true,validators:[Validators.required]});
 readonly loading=signal(false);
 readonly error=signal(false);
 readonly busy=signal(false);
 allowed(){return ['roles.read','roles.manage','merchant.manage'].every(p=>this.session.hasPermission(p));}
 constructor(){this.load();}
 load(){if(!this.allowed()||this.loading())return;this.loading.set(true);this.error.set(false);this.api.roles().pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.loading.set(false))).subscribe({next:r=>this.roles.set(r),error:()=>this.error.set(true)});}
 submit(){
 const ids=[...new Set(this.userIds())],role=this.roles().find(r=>r.id===this.role.value);
 if(!this.allowed()||this.disabled()||this.busy()||!role||role.name==='OWNER'||!ids.length||ids.length>100||ids.includes(this.session.profile()?.userId??''))return;
 this.busy.set(true);this.pending.emit(true);
 this.dialogs.confirm({title:'Replace assigned roles',message:'Replace existing roles for '+ids.length+' selected user(s) with '+role.name+'? Their workspace permissions will change.',confirmLabel:'Assign role'}).pipe(
 filter(result=>!!result&&this.allowed()&&ids.length===this.userIds().length&&ids.every(id=>this.userIds().includes(id))),
 switchMap(()=>defer(()=>this.api.assign(ids,role.id))),takeUntilDestroyed(this.destroy),finalize(()=>{this.busy.set(false);this.pending.emit(false);})
 ).subscribe({next:r=>{this.notifications.success(r.affected+' user roles updated.');this.role.reset();this.changed.emit();},error:()=>this.notifications.error('Unable to assign role.')});
 }
}
