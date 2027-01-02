import { Routes } from '@angular/router';
import { CONTENT } from './data/public-content';
import { DOC_SECTIONS } from './data/api-docs-content';
const apiDocRoutes:Routes=DOC_SECTIONS.map(section=>({path:section.path.slice(1),pathMatch:'full',title:'PayRail API | '+section.label,data:{section:section.id},loadComponent:()=>import('./features/api-docs/api-docs').then(m=>m.ApiDocs)}));
const contentRoutes:Routes=Object.keys(CONTENT).map(path=>({path,title:'PayRail | '+CONTENT[path].eyebrow,data:{page:path},loadComponent:()=>import('./features/content-page/content-page').then(m=>m.ContentPageView)}));
export const PUBLIC_ROUTES:Routes=[
  {path:'',pathMatch:'full',title:'PayRail | Payment technology sandbox',loadComponent:()=>import('./features/home/home').then(m=>m.Home)},
  ...contentRoutes,
  ...apiDocRoutes,
  {path:'newsroom',pathMatch:'full',title:'PayRail | Newsroom',loadComponent:()=>import('./features/newsroom/newsroom').then(m=>m.Newsroom)},
  {path:'newsroom/:slug',title:'PayRail | Product update',loadComponent:()=>import('./features/news-article/news-article').then(m=>m.NewsArticleView)},
  {path:'help-centre',title:'PayRail | Help centre',loadComponent:()=>import('./features/help-centre/help-centre').then(m=>m.HelpCentre)},
  {path:'how-to-use',title:'PayRail | How to use',loadComponent:()=>import('./features/how-to-use/how-to-use').then(m=>m.HowToUse)},
  {path:'not-found',title:'PayRail | Page not found',loadComponent:()=>import('./features/not-found/not-found').then(m=>m.PublicNotFound)}
];