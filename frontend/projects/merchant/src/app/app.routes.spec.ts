import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterOutlet, Routes, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { SessionStore } from 'shared-core';
import { routes } from './app.routes';
import { PAYMENT_ROUTES } from './features/payments/payments.routes';

@Component({template:'<router-outlet />',imports:[RouterOutlet]})
class ShellStub {}
@Component({template:'Test route'})
class PageStub {}
// Keep the real navigation configuration and guards while replacing views
// and their network requests with inert fixtures.
function fixtureRoutes(source: Routes): Routes {
  return source.map(route => {
    if (route.redirectTo !== undefined) return {...route};
    if (route.children) {
      const {loadComponent, ...rest} = route;
      return {...rest,component:ShellStub,children:fixtureRoutes(route.children)};
    }
    if (route.path === 'payments' && route.loadChildren) {
      const {loadChildren,...rest} = route;
      return {...rest,children:fixtureRoutes(PAYMENT_ROUTES)};
    }
    if (route.loadChildren) {
      const {loadChildren,...rest} = route;
      return {...rest,children:[{path:'',component:PageStub}]};
    }
    const {loadComponent,...rest} = route;
    return {...rest,component:PageStub};
  });
}
describe('Workspace routes',()=>{
  afterEach(()=>TestBed.resetTestingModule());
  async function setup(authenticated:boolean,permitted:boolean){
    const valid=signal(authenticated);
    const profile=signal(authenticated?{userId:'fixture-user'}:null);
    TestBed.configureTestingModule({providers:[
      provideRouter(fixtureRoutes(routes)),
      {provide:SessionStore,useValue:{profile,token:()=>valid()?'fixture-token':null,hasPermission:()=>valid()&&permitted}}
    ]});
    const harness=await RouterTestingHarness.create();
    return {harness,router:TestBed.inject(Router),valid};
  }
  it('redirects the authenticated root to the overview',async()=>{
    const {harness,router}=await setup(true,true);
    await harness.navigateByUrl('/');
    expect(router.url).toBe('/overview');
  });
  it('protects the root and child routes when signed out',async()=>{
    const {harness,router}=await setup(false,false);
    await harness.navigateByUrl('/');
    expect(router.url).toBe('/login');
    await harness.navigateByUrl('/account');
    expect(router.url).toBe('/login');
  });
  it('shows the forbidden page rather than a login redirect when permissions are missing',async()=>{
    const {harness,router}=await setup(true,false);
    await harness.navigateByUrl('/payments');
    expect(router.url).toBe('/forbidden');
  });
  it('checks authentication again when navigating between workspace pages',async()=>{
    const {harness,router,valid}=await setup(true,true);
    await harness.navigateByUrl('/overview');
    valid.set(false);
    await harness.navigateByUrl('/account');
    expect(router.url).toBe('/login');
  });
});
