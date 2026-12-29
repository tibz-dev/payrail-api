import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { PageHeader } from 'shared-ui';

@Component({
  selector: 'payrail-forbidden',
  imports: [RouterLink, MatButtonModule, MatCardModule, MatIconModule, PageHeader],
  templateUrl: './forbidden.html',
  styleUrl: './forbidden.scss',
})
export class Forbidden {}
