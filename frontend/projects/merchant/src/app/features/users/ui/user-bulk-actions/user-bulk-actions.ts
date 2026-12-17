import { Component,input,output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { BulkAction } from '../../data-access/user-bulk.api';
@Component({selector:'payrail-user-bulk-actions',imports:[MatButtonModule],templateUrl:'./user-bulk-actions.html',styleUrl:'./user-bulk-actions.scss'})
export class UserBulkActions { readonly count=input.required<number>(); readonly busy=input(false); readonly action=output<BulkAction>(); readonly clear=output<void>(); }
