import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { MembershipStatus } from './membership-status';

describe('MembershipStatus', () => {
  afterEach(() => TestBed.resetTestingModule());
  it('keeps membership, restrictions and activation status distinct', async () => {
    await TestBed.configureTestingModule({ imports: [MembershipStatus] }).compileComponents();
    const fixture = TestBed.createComponent(MembershipStatus);
    fixture.componentRef.setInput('user', {
      userId: 'member', email: 'member@example.test', owner: false, status: 'ACTIVE', restricted: true, activationRequired: true,
    });
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Active');
    expect(text).toContain('Restricted');
    expect(text).toContain('Activation required');
  });
});
