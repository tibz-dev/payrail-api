import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { PageHeader } from './page-header';

describe('PageHeader', () => {
  afterEach(() => TestBed.resetTestingModule());
  it('renders the supplied heading, accessible id and description', async () => {
    await TestBed.configureTestingModule({ imports: [PageHeader] }).compileComponents();
    const fixture = TestBed.createComponent(PageHeader);
    fixture.componentRef.setInput('heading', 'Payments');
    fixture.componentRef.setInput('headingId', 'payments-title');
    fixture.componentRef.setInput('description', 'Sandbox transactions');
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('h1')?.textContent).toBe('Payments');
    expect(element.querySelector('h1')?.id).toBe('payments-title');
    expect(element.querySelector('p')?.textContent).toBe('Sandbox transactions');
  });
});
