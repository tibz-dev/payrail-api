import { Component,input } from '@angular/core';
import { SessionStatus as Status } from '../../data-access/device-sessions.api';
@Component({selector:'payrail-session-status',templateUrl:'./session-status.html',styleUrl:'./session-status.scss'})
export class SessionStatus { readonly status=input.required<Status>(); }
