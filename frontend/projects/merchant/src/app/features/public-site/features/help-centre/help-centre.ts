import { Component,computed,signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { HELP } from '../../data/public-content';
import { SiteCta } from '../../ui/site-cta/site-cta';
@Component({selector:'payrail-help-centre',imports:[RouterLink,FormsModule,MatIconModule,SiteCta],templateUrl:'./help-centre.html',styleUrl:'./help-centre.scss'})
export class HelpCentre {
  readonly articles=HELP;
  readonly categories=['All',...new Set(HELP.map(article=>article.category))];
  readonly search=signal('');
  readonly category=signal('All');
  readonly filtered=computed(()=>{const query=this.search().trim().toLowerCase();return this.articles.filter(article=>(this.category()==='All'||article.category===this.category())&&(!query||[article.question,article.answer,article.category].join(' ').toLowerCase().includes(query)));});
  clear(){this.search.set('');this.category.set('All');}
}
