import { describe, expect, it } from 'vitest';
import { API_BASE, DOC_SECTIONS, HEALTH_URL, LANGUAGES, PUBLIC_RESPONSES } from '../../data/api-docs-content';
import { parseHealth } from './api-docs';

describe('Public API documentation',()=>{
  it('maps every language example to the implemented public health URL',()=>{
    expect(HEALTH_URL).toBe(API_BASE+'/health');
    expect(LANGUAGES.map(item=>item.id)).toEqual(['java','csharp','python','javascript']);
    for(const item of LANGUAGES){
      expect(item.code).toContain(HEALTH_URL);
      expect(item.code).not.toContain('Authorization');
      expect(item.code).not.toContain('X-API-Key');
    }
    expect(DOC_SECTIONS.map(item=>item.path)).toEqual(['/api-docs','/api-docs/understanding','/api-docs/first-request','/api-docs/faq','/api-docs/swagger']);
  });
  it('recognizes the two actual health responses',()=>{
    expect(parseHealth(200,{status:'UP'})).toEqual({status:200,body:PUBLIC_RESPONSES[0].body,kind:'up'});
    expect(parseHealth(503,{status:'DOWN'})).toEqual({status:503,body:PUBLIC_RESPONSES[1].body,kind:'down'});
  });
  it('rejects malformed or unrelated responses without displaying arbitrary content',()=>{
    expect(parseHealth(200,null).kind).toBe('unexpected');
    expect(parseHealth(200,{status:'DOWN'}).kind).toBe('unexpected');
    expect(parseHealth(503,{status:'UP'}).kind).toBe('unexpected');
    expect(parseHealth(502,{error:'unexpected'}).kind).toBe('unexpected');
    expect(parseHealth(200,{status:'UP',secret:'redact'}).body).not.toContain('secret');
  });
});
