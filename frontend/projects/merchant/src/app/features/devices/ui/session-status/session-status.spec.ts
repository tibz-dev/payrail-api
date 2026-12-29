import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { SessionStatus } from './session-status';

describe('SessionStatus', () => {
  afterEach(() => TestBed.resetTestingModule());
  it('renders all session states without implying online status', async () => {
    await TestBed.configureTestingModule({ imports: [SessionStatus] }).compileComponents();
    const fixture = TestBed.createComponent(SessionStatus);
    for (const [status, label] of [['UNEXPIRED','Unexpired'],['EXPIRED','Expired'],['REVOKED','Revoked'],['INVALIDATED','Invalidated']]) {
      fixture.componentRef.setInput('status', status);
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe(label);
    }
  });
});
