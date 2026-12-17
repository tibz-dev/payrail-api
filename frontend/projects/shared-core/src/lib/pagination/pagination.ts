import { HttpParams } from '@angular/common/http';

export const PAGE_SIZES = [10, 25, 50, 100] as const;
export type PageSize = typeof PAGE_SIZES[number];
export interface PageQuery { pageIndex: number; pageSize: PageSize; }
export interface CountedPage<T> { items: T[]; total: number; }
export interface CursorPage<T> { items: T[]; nextCursor: string | null; }
export const DEFAULT_PAGE: PageQuery = { pageIndex: 0, pageSize: 25 };

export function offsetParams(query: PageQuery): HttpParams {
  const offset = query.pageIndex * query.pageSize;
  if (!Number.isSafeInteger(query.pageIndex) || query.pageIndex < 0 ||
      !PAGE_SIZES.includes(query.pageSize) || !Number.isSafeInteger(offset)) {
    throw new Error('Invalid pagination query');
  }
  return new HttpParams().set('offset', offset).set('limit', query.pageSize);
}
