import { Component,input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { SiteLink } from '../../data/public-content';
@Component({selector:'payrail-site-cta',imports:[RouterLink,MatIconModule],templateUrl:'./site-cta.html',styleUrl:'./site-cta.scss'})
export class SiteCta{readonly heading=input('Explore PayRail');readonly description=input.required<string>();readonly link=input.required<SiteLink>();}
