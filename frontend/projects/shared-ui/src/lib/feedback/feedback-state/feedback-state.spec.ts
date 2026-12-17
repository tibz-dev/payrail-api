import { TestBed } from '@angular/core/testing';
import { describe, it, expect, vi } from 'vitest';
import { FeedbackState } from './feedback-state';

describe('FeedbackState', () => {
  async function setup(kind: 'loading' | 'empty' | 'error') {
    await TestBed.configureTestingModule({ imports: [FeedbackState] }).compileComponents();
    const fixture = TestBed.createComponent(FeedbackState);
    fixture.componentRef.setInput('kind', kind);
    fixture.componentRef.setInput('title', 'Test title');
    fixture.componentRef.setInput('actionLabel', 'Retry');
    fixture.detectChanges();
    return fixture;
  }
  it('shows loading without retry', async () => {
    const fixture = await setup('loading');
    expect(fixture.nativeElement.querySelector('mat-spinner')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
  });
  it('announces errors and emits retry', async () => {
    const fixture = await setup('error');
    const action = vi.fn();
    fixture.componentInstance.action.subscribe(action);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
    fixture.nativeElement.querySelector('button').click();
    expect(action).toHaveBeenCalledOnce();
  });
  it('renders empty state title', async () => {
    const fixture = await setup('empty');
    expect(fixture.nativeElement.querySelector('h2').textContent).toContain('Test title');
  });
});
