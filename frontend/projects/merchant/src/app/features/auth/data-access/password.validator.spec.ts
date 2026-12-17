import { FormControl } from '@angular/forms';
import { describe, it, expect } from 'vitest';
import { payrailPassword } from './password.validator';
describe('password policy', () => {
  it('rejects short and blank passwords', () => {
    expect(payrailPassword(new FormControl('short'))).not.toBeNull();
    expect(payrailPassword(new FormControl(' '.repeat(12)))).not.toBeNull();
  });
  it('checks UTF-8 byte length', () => {
    expect(payrailPassword(new FormControl('é'.repeat(37)))).not.toBeNull();
    expect(payrailPassword(new FormControl('é'.repeat(36)))).toBeNull();
  });
});
