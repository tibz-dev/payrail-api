import { AbstractControl, ValidationErrors } from '@angular/forms';
export function payrailPassword(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  return typeof value === 'string' && value.trim() && value.length >= 12 && new TextEncoder().encode(value).length <= 72 ? null : { passwordPolicy: true };
}
