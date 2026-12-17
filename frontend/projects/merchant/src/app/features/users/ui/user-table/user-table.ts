import { Component,input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { UserItem } from '../../data-access/users.models';
@Component({selector:'payrail-user-table',imports:[RouterLink,MatTableModule],templateUrl:'./user-table.html',styleUrl:'./user-table.scss'})
export class UserTable { readonly items=input.required<UserItem[]>(); readonly columns=['email','access','status']; }
