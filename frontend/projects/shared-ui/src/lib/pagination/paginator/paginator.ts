import { Component, input, output } from '@angular/core';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';

@Component({
  selector: 'payrail-paginator',
  imports: [MatPaginatorModule],
  templateUrl: './paginator.html',
  styleUrl: './paginator.scss',
})
export class Paginator {
  readonly total = input.required<number>();
  readonly pageIndex = input(0);
  readonly pageSize = input(25);
  readonly disabled = input(false);
  readonly pageChange = output<PageEvent>();
}
