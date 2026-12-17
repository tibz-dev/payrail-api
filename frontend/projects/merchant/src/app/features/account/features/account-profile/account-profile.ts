import { Component,inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { SessionStore } from 'shared-core';
@Component({selector:'payrail-account-profile',imports:[RouterLink],templateUrl:'./account-profile.html',styleUrl:'./account-profile.scss'})
export class AccountProfile { readonly profile=inject(SessionStore).profile; }
