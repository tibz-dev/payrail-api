import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Component,inject,signal,DestroyRef } from '@angular/core';
import { FormBuilder,ReactiveFormsModule,Validators } from '@angular/forms';
import { Router,RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { defer,finalize } from 'rxjs';
import {PasswordField,NotificationService,PageHeader} from 'shared-ui';
import { SessionStore } from 'shared-core';
import { payrailPassword } from '../../../auth/data-access/password.validator';
import { AccountApi } from '../../data-access/account.api';
@Component({selector:'payrail-change-password',imports:[MatCardModule,MatIconModule,PageHeader,RouterLink,ReactiveFormsModule,MatButtonModule,PasswordField],templateUrl:'./change-password.html',styleUrl:'./change-password.scss'})
export class ChangePassword {
 private readonly api=inject(AccountApi);
 private readonly session=inject(SessionStore);
 private readonly router=inject(Router);
 private readonly notifications=inject(NotificationService);
 private readonly destroy=inject(DestroyRef);
 private readonly fb=inject(FormBuilder).nonNullable;
 readonly form=this.fb.group({currentPassword:['',[Validators.required,c=>new TextEncoder().encode(c.value).length>72?{length:true}:null]],newPassword:['',payrailPassword],confirmPassword:['',Validators.required]});
 readonly busy=signal(false);
 readonly error=signal('');
 submit(){
 if(this.busy())return;
 this.form.markAllAsTouched();this.error.set('');
 const v=this.form.getRawValue();
 if(this.form.invalid)return;
 if(v.newPassword!==v.confirmPassword){this.error.set('New passwords must match.');return;}
 if(v.currentPassword===v.newPassword){this.error.set('Choose a different password.');return;}
 this.busy.set(true);
 defer(()=>this.api.changePassword(v.currentPassword,v.newPassword)).pipe(takeUntilDestroyed(this.destroy),finalize(()=>{this.form.reset();this.busy.set(false);})).subscribe({next:()=>{this.session.clear();this.notifications.success('Password changed. Sign in again.');void this.router.navigate(['/login'],{replaceUrl:true});},error:()=>this.error.set('Unable to change password. Check your current password and try again.')});
 }
}
