import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { PageHeader,FeedbackState } from 'shared-ui';
import { Component,inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionStore } from 'shared-core';
@Component({selector:'payrail-account-profile',imports:[MatCardModule,MatIconModule,PageHeader,FeedbackState,MatButtonModule,RouterLink],templateUrl:'./account-profile.html',styleUrl:'./account-profile.scss'})
export class AccountProfile { readonly profile=inject(SessionStore).profile; }
