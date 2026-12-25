/** Tests for the description and canonical address in `<head>`. */
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { findPage } from '../content/pages';
import { usePageMetadata } from './usePageMetadata';

const canonicals = (): (string | null)[] =>
  [...document.head.querySelectorAll('link[rel="canonical"]')].map((link) => link.getAttribute('href'));
const description = (): string | null | undefined =>
  document.head.querySelector('meta[name="description"]')?.getAttribute('content');

let original = '';
beforeEach(() => {
  original = document.head.innerHTML;
  document.head.innerHTML = '<meta name="description" content="old" />';
});
afterEach(() => {
  document.head.innerHTML = original;
});

describe('usePageMetadata', () => {
  it('follows the visitor from page to page', () => {
    const { rerender } = renderHook(({ path }) => usePageMetadata(path), { initialProps: { path: '/features' } });
    expect(canonicals()).toEqual(['https://cmdrest.com/features']);
    expect(description()).toBe(findPage('/features')?.description);
    rerender({ path: '/' });
    expect(canonicals()).toEqual(['https://cmdrest.com/']);
    expect(description()).toBe(findPage('/')?.description);
  });

  it('gives one address to pages that have two', () => {
    const { rerender } = renderHook(({ path }) => usePageMetadata(path), {
      initialProps: { path: '/docs/introduction' },
    });
    expect(canonicals()).toEqual(['https://cmdrest.com/docs']);
    rerender({ path: '/docs/hooks/' });
    // Not a page: the slug of hooks.md is lifecycle-hooks.
    expect(canonicals()).toEqual([]);
    rerender({ path: '/docs/lifecycle-hooks/' });
    expect(canonicals()).toEqual(['https://cmdrest.com/docs/lifecycle-hooks']);
  });
});
