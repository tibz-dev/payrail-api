import { describe, it, expect } from 'vitest';
import { offsetParams, DEFAULT_PAGE } from './pagination';
describe('pagination', () => {
  it('defaults to 25 rows', () => {
    expect(offsetParams(DEFAULT_PAGE).get('limit')).toBe('25');
  });
  it('converts zero-based page to offset', () => {
    expect(offsetParams({ pageIndex: 2, pageSize: 25 }).get('offset')).toBe('50');
  });
  it('rejects negative and fractional pages', () => {
    expect(() => offsetParams({ pageIndex: -1, pageSize: 25 })).toThrow();
    expect(() => offsetParams({ pageIndex: 0.5, pageSize: 25 })).toThrow();
  });
});
