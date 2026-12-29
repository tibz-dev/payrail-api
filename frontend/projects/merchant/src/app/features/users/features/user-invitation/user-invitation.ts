import { Component,inject,signal,DestroyRef } from '@angular/core';
import { FormBuilder,Validators,ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { FeedbackState,PageHeader } from 'shared-ui';
import { UserInvitationApi,InvitationRole } from '../../data-access/user-invitation.api';
@Component({selector:'payrail-user-invitation',imports:[ReactiveFormsModule,RouterLink,MatFormFieldModule,MatInputModule,MatSelectModule,MatButtonModule,MatCardModule,MatIconModule,FeedbackState,PageHeader],templateUrl:'./user-invitation.html',styleUrl:'./user-invitation.scss'})
export class UserInvitation {
 private readonly api=inject(UserInvitationApi);
 private readonly destroy=inject(DestroyRef);
 readonly form=inject(FormBuilder).nonNullable.group({email:['',[Validators.required,Validators.email,Validators.maxLength(255)]],roleId:['',Validators.required]});
 readonly roles=signal<InvitationRole[]>([]);
 readonly loading=signal(false);
 readonly loadError=signal(false);
 readonly busy=signal(false);
 readonly error=signal(false);
 readonly created=signal<string|null>(null);
 constructor(){this.loadRoles();}
 loadRoles(){if(this.loading())return;this.loading.set(true);this.loadError.set(false);this.api.roles().pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.loading.set(false))).subscribe({next:roles=>this.roles.set(roles),error:()=>this.loadError.set(true)});}
 submit(){this.form.markAllAsTouched();const {email,roleId}=this.form.getRawValue();if(this.form.invalid||this.busy()||this.created()||!this.roles().some(r=>r.id===roleId))return;this.busy.set(true);this.error.set(false);this.api.invite(email.trim().toLowerCase(),roleId).pipe(takeUntilDestroyed(this.destroy),finalize(()=>this.busy.set(false))).subscribe({next:r=>{this.created.set(r.userId);this.form.reset();},error:()=>this.error.set(true)});}
}
