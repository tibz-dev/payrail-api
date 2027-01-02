import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { FeatureCards } from '../../ui/feature-cards/feature-cards';
import { SiteCta } from '../../ui/site-cta/site-cta';
import { SERVICES,NEWS } from '../../data/public-content';
@Component({selector:'payrail-home',imports:[RouterLink,MatIconModule,FeatureCards,SiteCta],templateUrl:'./home.html',styleUrl:'./home.scss'})
export class Home {
  readonly services=SERVICES.slice(0,3);
  readonly news=NEWS.slice(0,2);
  readonly bars=[38,62,45,86,71,52,92,67,80,49,76,95];
}
