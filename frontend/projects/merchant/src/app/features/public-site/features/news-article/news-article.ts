import { Component, computed, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { NEWS } from '../../data/public-content';
@Component({selector:'payrail-news-article',imports:[RouterLink,MatIconModule],templateUrl:'./news-article.html',styleUrl:'./news-article.scss'})
export class NewsArticleView {
  private readonly route=inject(ActivatedRoute);
  private readonly params=toSignal(this.route.paramMap,{initialValue:this.route.snapshot.paramMap});
  readonly article=computed(()=>NEWS.find(item=>item.slug===this.params().get('slug')));
}