import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { DeviceStatus } from './device-status';

describe('DeviceStatus', () => {
  afterEach(() => TestBed.resetTestingModule());
  it('renders blocked and unblocked access states', async () => {
    await TestBed.configureTestingModule({ imports: [DeviceStatus] }).compileComponents();
    const fixture = TestBed.createComponent(DeviceStatus);
    fixture.componentRef.setInput('blocked', false);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('Unblocked');
    fixture.componentRef.setInput('blocked', true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('Blocked');
  });
});
