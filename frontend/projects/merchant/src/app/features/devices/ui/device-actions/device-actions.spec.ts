import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DeviceActions } from './device-actions';

describe('DeviceActions', () => {
  afterEach(() => TestBed.resetTestingModule());
  it('hides unavailable blocking actions and disables actions while a request is pending', async () => {
    await TestBed.configureTestingModule({ imports: [DeviceActions] }).compileComponents();
    const fixture = TestBed.createComponent(DeviceActions);
    fixture.componentRef.setInput('blocked', false);
    fixture.componentRef.setInput('canBlock', false);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('button')).toBeNull();
    fixture.componentRef.setInput('canBlock', true);
    fixture.detectChanges();
    const action = vi.fn();
    fixture.componentInstance.action.subscribe(action);
    element.querySelector('button')?.click();
    expect(action).toHaveBeenCalledWith('block');
    fixture.componentRef.setInput('busy', true);
    fixture.detectChanges();
    expect(element.querySelector('button')?.disabled).toBe(true);
    fixture.componentRef.setInput('blocked', true);
    fixture.detectChanges();
    expect(element.querySelector('button')?.textContent?.trim()).toBe('Restore device');
  });
});
