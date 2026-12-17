import { Component,input,output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
@Component({selector:'payrail-device-actions',imports:[MatButtonModule],templateUrl:'./device-actions.html',styleUrl:'./device-actions.scss'})
export class DeviceActions {
 readonly blocked=input.required<boolean>();
 readonly busy=input(false);
 readonly canBlock=input(false);
 readonly action=output<'block'|'restore'>();
}
