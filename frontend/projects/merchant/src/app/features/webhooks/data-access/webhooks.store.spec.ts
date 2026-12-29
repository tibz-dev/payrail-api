import { TestBed } from '@angular/core/testing';
import { lastValueFrom, of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { WebhooksApi } from './webhooks.api';
import { WebhooksStore } from './webhooks.store';

describe('WebhooksStore',()=>{
  afterEach(()=>TestBed.resetTestingModule());
  it('allows attempt history without inventing summary metadata for older deliveries',async()=>{
    const id='00000000-0000-0000-0000-000000000001';
    const attempt={attempt_number:1,http_status:null,outcome:'FAILED',attempted_at:'2026-01-01T00:00:00Z'};
    const list=vi.fn().mockReturnValue(of([])),attempts=vi.fn().mockReturnValue(of([attempt]));
    TestBed.configureTestingModule({providers:[WebhooksStore,{provide:WebhooksApi,useValue:{list,attempts}}]});
    const store=TestBed.inject(WebhooksStore);
    expect(await lastValueFrom(store.details(id))).toEqual({id,item:null,attempts:[attempt],loading:false,error:false});
    expect(attempts).toHaveBeenCalledWith(id);
    expect((await lastValueFrom(store.details('invalid'))).error).toBe(true);
    expect(attempts).toHaveBeenCalledTimes(1);
  });
});
