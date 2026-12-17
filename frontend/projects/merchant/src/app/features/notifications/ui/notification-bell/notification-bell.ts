import { Component,inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { NotificationCounter } from '../../data-access/notifications.store';
@Component({selector:'payrail-notification-bell',imports:[RouterLink,MatButtonModule,MatIconModule],templateUrl:'./notification-bell.html',styleUrl:'./notification-bell.scss'})
export class NotificationBell {readonly count=toSignal(inject(NotificationCounter).count$,{initialValue:null});}
