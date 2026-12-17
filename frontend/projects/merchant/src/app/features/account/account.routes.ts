import { Routes } from '@angular/router';
export const ACCOUNT_ROUTES:Routes=[
 {path:'devices/:id',loadComponent:()=>import('./features/personal-device-details/personal-device-details').then(m=>m.PersonalDeviceDetails)},
 {path:'devices',loadComponent:()=>import('./features/personal-devices/personal-devices').then(m=>m.PersonalDevices)},
 {path:'sessions/:id',loadComponent:()=>import('./features/personal-session-details/personal-session-details').then(m=>m.PersonalSessionDetails)},
 {path:'sessions',loadComponent:()=>import('./features/personal-sessions/personal-sessions').then(m=>m.PersonalSessions)},
 {path:'security/password',loadComponent:()=>import('./features/change-password/change-password').then(m=>m.ChangePassword)},
 {path:'security',loadComponent:()=>import('./features/account-security/account-security').then(m=>m.AccountSecurity)},
 {path:'',pathMatch:'full',loadComponent:()=>import('./features/account-profile/account-profile').then(m=>m.AccountProfile)}
];
