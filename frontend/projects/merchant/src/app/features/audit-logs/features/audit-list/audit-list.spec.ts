import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuditList } from './audit-list';
import { AuditApi } from '../../data-access/audit.api';

describe('AuditList', () => {
  afterEach(()=>TestBed.resetTestingModule());
  it('validates user IDs and the exclusive date range before requesting logs', async () => {
    const list = vi.fn().mockReturnValue(of({items:[],total:0}));
    await TestBed.configureTestingModule({imports:[AuditList],providers:[provideRouter([]),{provide:AuditApi,useValue:{list}}]}).compileComponents();
    const fixture = TestBed.createComponent(AuditList);
    const component = fixture.componentInstance;
    expect(list).toHaveBeenCalledTimes(1);
    component.form.patchValue({actorUserId:'invalid'});
    component.apply();
    expect(component.error()).toContain('UUIDs');
    expect(list).toHaveBeenCalledTimes(1);
    component.form.patchValue({actorUserId:'',from:'2026-01-02T12:00',to:'2026-01-02T12:00'});
    component.apply();
    expect(component.error()).toContain('date range');
    expect(list).toHaveBeenCalledTimes(1);
    component.form.patchValue({eventType:' security.session_revoked ',to:'2026-01-03T12:00'});
    component.apply();
    expect(component.error()).toBe('');
    expect(list).toHaveBeenLastCalledWith(expect.objectContaining({
      eventType:'security.session_revoked',
      from:new Date('2026-01-02T12:00').toISOString(),
      to:new Date('2026-01-03T12:00').toISOString(),
      pageIndex:0,
    }));
  });
});
