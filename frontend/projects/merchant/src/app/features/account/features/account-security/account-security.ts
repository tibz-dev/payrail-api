import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { PageHeader } from 'shared-ui';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({selector:'payrail-account-security',imports:[MatCardModule,MatIconModule,PageHeader,MatButtonModule,RouterLink],templateUrl:'./account-security.html',styleUrl:'./account-security.scss'})
export class AccountSecurity {}
