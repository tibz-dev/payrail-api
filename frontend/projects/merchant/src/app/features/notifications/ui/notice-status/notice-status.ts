import { Component, input } from '@angular/core';

@Component({
  selector: 'payrail-notice-status',
  templateUrl: './notice-status.html',
  styleUrl: './notice-status.scss',
})
export class NoticeStatus {
  readonly read = input.required<boolean>();
}
