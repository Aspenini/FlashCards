import { describe, it, expect } from 'bun:test';
import { DEFAULT_SET_CATEGORY, normalizeSetCategory } from '../src/lib/types';

describe('normalizeSetCategory', () => {
  it('keeps valid categories', () => {
    expect(normalizeSetCategory('academics')).toBe('academics');
    expect(normalizeSetCategory('literature')).toBe('literature');
  });

  it('defaults missing or invalid values to academics', () => {
    expect(DEFAULT_SET_CATEGORY).toBe('academics');
    expect(normalizeSetCategory(undefined)).toBe('academics');
    expect(normalizeSetCategory(null)).toBe('academics');
    expect(normalizeSetCategory('')).toBe('academics');
    expect(normalizeSetCategory('history')).toBe('academics');
    expect(normalizeSetCategory('Academics')).toBe('academics');
  });
});
