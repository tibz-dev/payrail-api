import { ParamMap } from '@angular/router';
import { PAGE_SIZES, PageSize } from 'shared-core';
import { PAYMENT_STATUSES, PaymentQuery, PaymentStatus } from './payments.models';
export function readPaymentQuery(params: ParamMap): PaymentQuery {
  const size = Number(params.get('size'));
  const pageSize = PAGE_SIZES.includes(size as PageSize) ? size as PageSize : 25;
  const index = Number(params.get('page') ?? '0');
  const status = params.get('status') as PaymentStatus;
  return { pageSize, pageIndex: Number.isSafeInteger(index) && index >= 0 && index * pageSize <= 100000 ? index : 0,
    status: PAYMENT_STATUSES.includes(status) ? status : '', sort: params.get('sort') === 'oldest' ? 'oldest' : 'newest', search: '' };
}
