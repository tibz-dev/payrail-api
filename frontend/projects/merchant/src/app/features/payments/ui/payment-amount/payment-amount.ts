import { Component, input, computed } from '@angular/core';
@Component({ selector:'payrail-payment-amount', templateUrl:'./payment-amount.html', styleUrl:'./payment-amount.scss' })
export class PaymentAmount {
  readonly minor = input.required<number>();
  readonly currency = input.required<string>();
  readonly formatted = computed(() => {
    const amount = this.minor(), currency = this.currency();
    if (!Number.isSafeInteger(amount) || currency !== 'ZAR') return amount + ' ' + currency + ' (minor units)';
    return new Intl.NumberFormat('en-ZA', { style:'currency', currency:'ZAR' }).format(amount / 100);
  });
}
