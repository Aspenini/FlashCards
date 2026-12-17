import { describe, it, expect } from 'bun:test';
import {
  DEFAULT_CATEGORY_FILTER,
  DEFAULT_SET_CATEGORY,
  SET_CATEGORIES,
  normalizeCategoryFilter,
  normalizeSetCategory,
} from '../src/lib/types';

describe('normalizeSetCategory', () => {
  it('keeps valid categories', () => {
    expect(normalizeSetCategory('academics')).toBe('academics');
    expect(normalizeSetCategory('literature')).toBe('literature');
    expect(normalizeSetCategory('biology')).toBe('biology');
    expect(normalizeSetCategory('social studies')).toBe('social studies');
  });

  it('defaults missing or invalid values to academics', () => {
    expect(DEFAULT_SET_CATEGORY).toBe('academics');
    expect(normalizeSetCategory(undefined)).toBe('academics');
    expect(normalizeSetCategory(null)).toBe('academics');
    expect(normalizeSetCategory('')).toBe('academics');
    expect(normalizeSetCategory('history')).toBe('academics');
    expect(normalizeSetCategory('Academics')).toBe('academics');
    expect(normalizeSetCategory('all')).toBe('academics');
  });
});

describe('normalizeCategoryFilter', () => {
  it('keeps all and every supported category', () => {
    expect(normalizeCategoryFilter('all')).toBe('all');
    expect(normalizeCategoryFilter('academics')).toBe('academics');
    expect(normalizeCategoryFilter('literature')).toBe('literature');
    expect(normalizeCategoryFilter('biology')).toBe('biology');
    expect(normalizeCategoryFilter('social studies')).toBe('social studies');
    expect(normalizeCategoryFilter('high-school')).toBe('biology');
  });

  it('defaults missing or invalid values to all', () => {
    expect(DEFAULT_CATEGORY_FILTER).toBe('all');
    expect(normalizeCategoryFilter(undefined)).toBe('all');
    expect(normalizeCategoryFilter(null)).toBe('all');
    expect(normalizeCategoryFilter('')).toBe('all');
    expect(normalizeCategoryFilter('history')).toBe('all');
  });
});

it('recognizes every category explicitly declared by a bundled set', async () => {
  for (const path of new Bun.Glob('bundled/*.json').scanSync('.')) {
    const { category } = await Bun.file(path).json();
    if (category !== undefined) expect(SET_CATEGORIES, path).toContain(category);
  }
});
