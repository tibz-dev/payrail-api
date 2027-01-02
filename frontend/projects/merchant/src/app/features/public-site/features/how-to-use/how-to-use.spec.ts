import { describe, expect, it } from 'vitest';
import { HowToUse } from './how-to-use';
describe('Public fictional walkthrough',()=>{
  it('selects an outcome and resets locally',()=>{
    const page=new HowToUse();
    expect(page.result().label).toBe('Pending');
    page.select('success');
    page.resultVisible.set(true);
    expect(page.result().title).toBe('Sample record completed');
    page.select('failed');
    expect(page.resultVisible()).toBe(false);
    expect(page.result().label).toBe('Failed');
    page.reset();
    expect(page.selected()).toBe('pending');
  });
});