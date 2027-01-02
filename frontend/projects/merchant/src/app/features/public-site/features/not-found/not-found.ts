import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
@Component({selector:'payrail-public-not-found',imports:[RouterLink],template:`<section class="inner-hero"><div class="site-container"><div class="inner-copy"><span class="section-label">PAGE NOT FOUND</span><h1>We couldn't find that page.</h1><p>Return to the homepage or find answers in the help centre.</p><a routerLink="/" class="site-button">Back to home</a> <a routerLink="/help-centre" class="text-link">Help centre</a></div></div></section>`})
export class PublicNotFound {}