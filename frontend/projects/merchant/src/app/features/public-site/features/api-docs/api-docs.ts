import { Component, computed, inject, signal, DestroyRef } from '@angular/core';
import { ActivatedRoute, RouterLink, RouterLinkActive } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { API_BASE, HEALTH_URL, SWAGGER_URL, OPENAPI_URL, DOC_SECTIONS, LANGUAGES, PUBLIC_RESPONSES, TROUBLESHOOTING, API_FAQ, LanguageId, DocSection } from '../../data/api-docs-content';

type ProbeResult = {status:number; body:string; kind:'up'|'down'|'unexpected'};
export function parseHealth(status:number, payload:unknown):ProbeResult {
  const state=typeof payload==='object'&&payload!==null&&'status' in payload?payload.status:undefined;
  if(status===200&&state==='UP') return {status,body:JSON.stringify({status:'UP'},null,2),kind:'up'};
  if(status===503&&state==='DOWN') return {status,body:JSON.stringify({status:'DOWN'},null,2),kind:'down'};
  return {status,body:'Unexpected response. The health endpoint should return a status of UP or DOWN.',kind:'unexpected'};
}
@Component({selector:'payrail-api-docs',imports:[RouterLink,RouterLinkActive,MatIconModule],templateUrl:'./api-docs.html',styleUrl:'./api-docs.scss'})
export class ApiDocs {
  private readonly route=inject(ActivatedRoute);
  private readonly routeData=toSignal(this.route.data,{initialValue:this.route.snapshot.data});
  readonly section=computed(()=>this.routeData()['section'] as DocSection||'overview');
  readonly sections=DOC_SECTIONS;
  readonly current=computed(()=>DOC_SECTIONS.find(item=>item.id===this.section())||DOC_SECTIONS[0]);
  readonly base=API_BASE;
  readonly healthUrl=HEALTH_URL;
  readonly swaggerUrl=SWAGGER_URL;
  readonly openapiUrl=OPENAPI_URL;
  readonly languages=LANGUAGES;
  readonly language=signal<LanguageId>('java');
  readonly example=computed(()=>LANGUAGES.find(item=>item.id===this.language())||LANGUAGES[0]);
  readonly responses=PUBLIC_RESPONSES;
  readonly troubleshooting=TROUBLESHOOTING;
  readonly faq=API_FAQ;
  readonly copyMessage=signal('');
  readonly pending=signal(false);
  readonly result=signal<ProbeResult|null>(null);
  readonly error=signal('');
  private controller:AbortController|null=null;
  constructor(){inject(DestroyRef).onDestroy(()=>this.controller?.abort());}
  selectLanguage(id:LanguageId){this.language.set(id);this.copyMessage.set('');}
  async copyCode(){
    try {
      await navigator.clipboard.writeText(this.example().code);
      this.copyMessage.set('Copied code.');
    }catch{
      this.copyMessage.set('Clipboard unavailable. Select the code to copy it manually.');
    }
  }
  async checkHealth() {
    if(this.pending()) return;
    this.pending.set(true);this.error.set('');this.result.set(null);
    const controller=new AbortController();this.controller=controller;
    const timeout=setTimeout(()=>controller.abort(),60000);
    try{
      const response=await fetch('/health',{method:'GET',headers:{Accept:'application/json'},credentials:'omit',cache:'no-store',signal:controller.signal});
      let payload:unknown=null;
      if(response.headers.get('content-type')?.includes('application/json')) {
        try{payload=await response.json();}catch{payload=null;}
      }
      this.result.set(parseHealth(response.status,payload));
    }catch{
      this.error.set('The status request could not complete. The sandbox may be starting or temporarily unavailable. Please try again shortly.');
    }finally{
      clearTimeout(timeout);this.controller=null;this.pending.set(false);
    }
  }
}
