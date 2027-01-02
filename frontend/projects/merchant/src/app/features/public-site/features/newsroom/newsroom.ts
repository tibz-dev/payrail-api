import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { NEWS } from '../../data/public-content';
@Component({selector:'payrail-newsroom',imports:[RouterLink,MatIconModule],templateUrl:'./newsroom.html',styleUrl:'./newsroom.scss'})
export class Newsroom {
  readonly categories=['All',...new Set(NEWS.map(item=>item.category))];
  readonly category=signal('All');
  readonly articles=computed(()=>NEWS.filter(item=>this.category()==='All'||item.category===this.category()));
}