import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NotificationsApi } from './notifications.api';
import { NotificationCounter } from './notifications.store';

describe('NotificationCounter', () => {
  afterEach(() => { TestBed.resetTestingModule(); vi.useRealTimers(); });
  it('shares the unread count request and distinguishes unavailable from zero', () => {
    vi.useFakeTimers();
    const count = vi.fn().mockReturnValueOnce(of({count:0})).mockReturnValueOnce(throwError(()=>new Error('unavailable')));
    TestBed.configureTestingModule({providers:[{provide:NotificationsApi,useValue:{count}}]});
    const counter = TestBed.inject(NotificationCounter);
    const first = vi.fn(), second = vi.fn();
    const a = counter.count$.subscribe(first), b = counter.count$.subscribe(second);
    try {
      counter.update();
      expect(count).toHaveBeenCalledTimes(1);
      expect(first).toHaveBeenLastCalledWith(0);
      expect(second).toHaveBeenLastCalledWith(0);
      counter.update();
      expect(count).toHaveBeenCalledTimes(2);
      expect(first).toHaveBeenLastCalledWith(null);
      expect(second).toHaveBeenLastCalledWith(null);
    } finally { a.unsubscribe(); b.unsubscribe(); }
  });
});
