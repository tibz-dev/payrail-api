import { Component, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { Notice } from '../../data-access/notifications.api';
import { NoticeStatus } from '../notice-status/notice-status';

@Component({
  selector: 'payrail-notice-row',
  imports: [DatePipe, RouterLink, MatIconModule, NoticeStatus],
  templateUrl: './notice-row.html',
  styleUrl: './notice-row.scss',
})
export class NoticeRow {
  readonly notice = input.required<Notice>();
}
