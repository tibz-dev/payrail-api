import { Component,input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { FeatureCard } from '../../data/public-content';
@Component({selector:'payrail-feature-cards',imports:[RouterLink,MatIconModule],templateUrl:'./feature-cards.html',styleUrl:'./feature-cards.scss'})
export class FeatureCards{readonly items=input.required<readonly FeatureCard[]>();}
