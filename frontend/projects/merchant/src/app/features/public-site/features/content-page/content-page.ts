import { Component, inject, computed } from '@angular/core';
import { ActivatedRoute,RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { CONTENT } from '../../data/public-content';
import { FeatureCards } from '../../ui/feature-cards/feature-cards';
import { SiteCta } from '../../ui/site-cta/site-cta';
@Component({selector:'payrail-content-page',imports:[RouterLink,MatIconModule,FeatureCards,SiteCta],templateUrl:'./content-page.html',styleUrl:'./content-page.scss'})
export class ContentPageView {
  private readonly route=inject(ActivatedRoute);
  private readonly data=toSignal(this.route.data,{initialValue:this.route.snapshot.data});
  readonly page=computed(()=>CONTENT[this.data()['page']]??CONTENT['about']);
}
