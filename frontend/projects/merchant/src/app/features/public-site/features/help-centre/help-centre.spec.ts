import { describe, expect, it } from 'vitest';
import { HelpCentre } from './help-centre';
describe('Public help search',()=>{
  it('filters questions by query and topic and clears filters',()=>{
    const page=new HelpCentre();
    page.search.set('real money');
    expect(page.filtered().some(item=>item.question==='Does PayRail move real money?')).toBe(true);
    page.category.set('Developers');
    expect(page.filtered().length).toBe(0);
    page.clear();
    expect(page.filtered().length).toBe(page.articles.length);
  });
});