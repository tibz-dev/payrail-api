import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { FormsModule } from '@angular/forms';
import { Component,inject,signal,DestroyRef } from '@angular/core';
import { ActivatedRoute,RouterLink,Router } from '@angular/router';
import { toSignal,takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { switchMap,combineLatest,BehaviorSubject,filter,finalize,defer } from 'rxjs';
import { FeedbackState,DialogService,NotificationService,PageHeader } from 'shared-ui';
import { UserDetailsStore } from '../../data-access/user-details.store';
import { SessionStore } from 'shared-core';
import { MembershipStatus } from '../../ui/membership-status/membership-status';
import { UserActions } from '../../ui/user-actions/user-actions';
import { UserActionsApi,UserAction } from '../../data-access/user-actions.api';
import { UserRoleAssignment } from '../user-role-assignment/user-role-assignment';
@Component({selector:'payrail-user-details',imports:[MatButtonModule,MatCardModule,MatIconModule,PageHeader,MembershipStatus,FormsModule,RouterLink,FeedbackState,UserActions,UserRoleAssignment],providers:[UserDetailsStore],templateUrl:'./user-details.html',styleUrl:'./user-details.scss'})
export class UserDetailsPage {
 private readonly store=inject(UserDetailsStore);
 private readonly refresh=new BehaviorSubject(0);
 readonly state=toSignal(combineLatest([inject(ActivatedRoute).paramMap,this.refresh]).pipe(switchMap(([params])=>this.store.load(params.get('id')??''))),{initialValue:{item:null,loading:true,error:false}});
 readonly session=inject(SessionStore);
 private readonly actions=inject(UserActionsApi);
 private readonly dialogs=inject(DialogService);
 private readonly notifications=inject(NotificationService);
 private readonly destroy=inject(DestroyRef);
 private readonly router=inject(Router);
 readonly roleBusy=signal(false);
 readonly blockUntil=signal('');
 readonly busy=signal(false);
 canManage(){const user=this.state().item?.user;return !!user&&!user.owner&&user.userId!==this.session.profile()?.userId&&this.session.hasPermission('team.manage')&&this.session.hasPermission('merchant.manage');}
 manage(action:UserAction){
  const user=this.state().item?.user;
  if(!user||!this.canManage()||this.busy()||this.roleBusy())return;
  const raw=action==='block'?this.blockUntil():'';
  const expiry=raw?new Date(raw):null;
  if(expiry&&(!Number.isFinite(expiry.getTime())||expiry.getTime()<=Date.now())){this.notifications.error('Choose a future block expiry.');return;}
  const expiresAt=expiry?.toISOString();
  const titles:Record<UserAction,string>={block:'Block access',ban:'Ban user',unblock:'Restore access',remove:'Remove from workspace','request-password-reset':'Request password reset'};
  this.busy.set(true);
  this.dialogs.confirm({title:titles[action],message:titles[action]+' for '+user.email+'? '+(expiry?'Block expires '+expiry.toLocaleString()+'. ':'')+'Blocking, banning or removing access revokes active workspace sessions. Restoration does not reactivate revoked sessions.',confirmLabel:titles[action],requireReason:action!=='request-password-reset'}).pipe(
   filter(result=>!!result&&this.canManage()&&this.state().item?.user.userId===user.userId),
   switchMap(result=>defer(()=>this.actions.execute(user.userId,action,result?.reason??'',expiresAt))),
   takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))
  ).subscribe({next:()=>{this.blockUntil.set('');this.notifications.success(action==='request-password-reset'?'Password reset requested; delivery is not confirmed.':'Workspace access updated.');if(this.state().item?.user.userId!==user.userId)return;if(action==='remove')void this.router.navigate(['/users']);else this.retry();},error:()=>this.notifications.error('Unable to complete account action.')});
 }
 retry(){this.refresh.next(this.refresh.value+1);}
}
