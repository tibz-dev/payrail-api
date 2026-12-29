import { Component,input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatTableModule } from '@angular/material/table';
import { DeviceStatus } from '../device-status/device-status';
import { DeviceItem } from '../../data-access/devices.models';
@Component({selector:'payrail-device-table',imports:[DatePipe,RouterLink,MatTableModule,DeviceStatus],templateUrl:'./device-table.html',styleUrl:'./device-table.scss'})
export class DeviceTable { readonly items=input.required<DeviceItem[]>(); readonly columns=['name','user','seen','status']; }
