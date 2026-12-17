import { Component,input,output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { UserItem } from '../../data-access/users.models';
import { UserAction } from '../../data-access/user-actions.api';
@Component({selector:'payrail-user-actions',imports:[MatButtonModule],templateUrl:'./user-actions.html',styleUrl:'./user-actions.scss'})
export class UserActions {
 readonly user=input.required<UserItem>();
 readonly busy=input(false);
 readonly action=output<UserAction>();
}
