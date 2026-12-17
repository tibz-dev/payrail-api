import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { PaymentAmount } from './payment-amount';
describe('PaymentAmount', () => {
  it('formats ZAR minor units using the currency formatter', () => {
    const fixture = TestBed.createComponent(PaymentAmount);
    fixture.componentRef.setInput('minor', 150000);
    fixture.componentRef.setInput('currency', 'ZAR');
    expect(fixture.componentInstance.formatted()).toBe(new Intl.NumberFormat('en-ZA',{style:'currency',currency:'ZAR'}).format(1500));
  });
  it('does not assume conversion rules for unsupported currencies', () => {
    const fixture = TestBed.createComponent(PaymentAmount);
    fixture.componentRef.setInput('minor', 100);
    fixture.componentRef.setInput('currency', 'JPY');
    expect(fixture.componentInstance.formatted()).toBe('100 JPY (minor units)');
  });
});
