import { Component, input } from '@angular/core';
import { UserItem } from '../../data-access/users.models';

@Component({
  selector: 'payrail-membership-status',
  templateUrl: './membership-status.html',
  styleUrl: './membership-status.scss',
})
export class MembershipStatus {
  readonly user = input.required<UserItem>();
}
