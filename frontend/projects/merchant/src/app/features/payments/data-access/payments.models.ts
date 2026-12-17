import { PageQuery } from 'shared-core';
export const PAYMENT_STATUSES = ['PENDING','PROCESSING','SUCCESS','FAILED','CANCELLED','EXPIRED'] as const;
export type PaymentStatus = typeof PAYMENT_STATUSES[number];
export interface PaymentItem { paymentRef: string; amountMinor: number; currency: string; reference: string; status: PaymentStatus; createdAt: string; }
export interface PaymentDetails { id: string; amount: number; currency: string; reference: string; status: PaymentStatus; checkoutUrl: string; expiresAt: string; createdAt: string; }
export interface PaymentQuery extends PageQuery { search: string; status: PaymentStatus | ''; sort: 'newest' | 'oldest'; }
