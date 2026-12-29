import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemePreference } from './theme-preference';

describe('ThemePreference', () => {
  const key = 'payrail.theme';
  afterEach(() => {
    const doc = TestBed.inject(DOCUMENT);
    doc.documentElement.removeAttribute('data-theme');
    doc.defaultView?.localStorage.removeItem(key);
    TestBed.resetTestingModule();
  });
  it('applies and persists a specific theme, then returns to system mode', () => {
    const doc = TestBed.inject(DOCUMENT);
    doc.defaultView?.localStorage.removeItem(key);
    const theme = TestBed.inject(ThemePreference);
    expect(theme.preference()).toBe('system');
    theme.set('dark');
    expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(doc.defaultView?.localStorage.getItem(key)).toBe('dark');
    theme.set('light');
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
    theme.set('system');
    expect(doc.documentElement.hasAttribute('data-theme')).toBe(false);
  });
  it('restores a saved preference and ignores unknown stored values', () => {
    const doc = TestBed.inject(DOCUMENT);
    doc.defaultView?.localStorage.setItem(key,'dark');
    expect(TestBed.inject(ThemePreference).preference()).toBe('dark');
    TestBed.resetTestingModule();
    doc.defaultView?.localStorage.setItem(key,'invalid');
    expect(TestBed.inject(ThemePreference).preference()).toBe('system');
    expect(doc.documentElement.hasAttribute('data-theme')).toBe(false);
  });
});
