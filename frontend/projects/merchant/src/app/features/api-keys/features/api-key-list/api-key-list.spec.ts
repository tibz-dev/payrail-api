import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionStore } from 'shared-core';
import { DialogService, NotificationService } from 'shared-ui';
import { ApiKeysApi } from '../../data-access/api-keys.api';
import { ApiKeyList } from './api-key-list';

describe('ApiKeyList', () => {
  afterEach(()=>TestBed.resetTestingModule());
  it('reveals a created key once and requires manage permission for mutations', async () => {
    const permitted = signal(true);
    const profile = signal({workspace:{merchantRef:'sandbox-workspace'}});
    const list = vi.fn().mockReturnValue(of([]));
    const create = vi.fn().mockReturnValue(of({id:'synthetic',apiKey:'fixture-only-test-credential',createdAt:'2026-01-01T00:00:00Z'}));
    const revoke = vi.fn().mockReturnValue(of(undefined));
    await TestBed.configureTestingModule({imports:[ApiKeyList],providers:[
      {provide:ApiKeysApi,useValue:{list,create,revoke}},
      {provide:SessionStore,useValue:{profile,hasPermission:(permission:string)=>permission==='api_keys.read'||permitted()}},
      {provide:DialogService,useValue:{confirm:()=>of({})}},
      {provide:NotificationService,useValue:{success:vi.fn(),error:vi.fn()}},
    ]}).compileComponents();
    const fixture = TestBed.createComponent(ApiKeyList);
    const component = fixture.componentInstance;
    expect(component.revealed()).toBeNull();
    component.create();
    expect(create).toHaveBeenCalledTimes(1);
    expect(component.revealed()).toBe('fixture-only-test-credential');
    component.create();
    expect(create).toHaveBeenCalledTimes(1);
    component.dismissKey();
    expect(component.revealed()).toBeNull();
    permitted.set(false);
    component.create();
    component.revoke('synthetic');
    expect(create).toHaveBeenCalledTimes(1);
    expect(revoke).not.toHaveBeenCalled();
  });
});
