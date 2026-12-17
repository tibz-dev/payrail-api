import { Routes } from '@angular/router';
export const ACCOUNT_ROUTES:Routes=[
 {path:'security/password',loadComponent:()=>import('./features/change-password/change-password').then(m=>m.ChangePassword)},
 {path:'security',loadComponent:()=>import('./features/account-security/account-security').then(m=>m.AccountSecurity)},
 {path:'',pathMatch:'full',loadComponent:()=>import('./features/account-profile/account-profile').then(m=>m.AccountProfile)}
];
