import { Routes } from '@angular/router';
export const NOTIFICATION_ROUTES:Routes=[{path:'',pathMatch:'full',loadComponent:()=>import('./features/notification-inbox/notification-inbox').then(m=>m.NotificationInbox)},{path:':id',loadComponent:()=>import('./features/notification-details/notification-details').then(m=>m.NotificationDetails)}];
