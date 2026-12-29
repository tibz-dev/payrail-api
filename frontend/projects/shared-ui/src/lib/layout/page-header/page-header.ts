import { Component, input } from '@angular/core';

@Component({
  selector: 'payrail-page-header',
  templateUrl: './page-header.html',
  styleUrl: './page-header.scss',
})
export class PageHeader {
  readonly heading = input.required<string>();
  readonly description = input('');
  readonly headingId = input('page-heading');
}
