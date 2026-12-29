import { Component, input } from '@angular/core';

@Component({
  selector: 'payrail-device-status',
  templateUrl: './device-status.html',
  styleUrl: './device-status.scss',
})
export class DeviceStatus {
  readonly blocked = input.required<boolean>();
}
