import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { NoticeStatus } from './notice-status';

describe('NoticeStatus', () => {
  afterEach(()=>TestBed.resetTestingModule());
  it('shows read and unread status explicitly', async () => {
    await TestBed.configureTestingModule({imports:[NoticeStatus]}).compileComponents();
    const fixture = TestBed.createComponent(NoticeStatus);
    fixture.componentRef.setInput('read',false);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('Unread');
    fixture.componentRef.setInput('read',true);
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent?.trim()).toBe('Read');
  });
});
