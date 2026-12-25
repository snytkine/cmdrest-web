/**
 * Tests for the static HTML of the pages and for the moment React takes
 * it over in the browser: nothing may differ, or React throws the static
 * page away and renders it again.
 */
import { StrictMode } from 'react';
import { act } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { docPages } from './docs/config';
import { clearDocCache, getRenderedDoc } from './docs/render';
import { loadDocs, pages, render } from './entry-server';
import { adoptStaticDoc, hasStaticPage } from './startup';

/** Static HTML per path, made once like the build does. */
const staticHtml = new Map<string, string>();

beforeAll(async () => {
  await loadDocs();
  for (const { path } of pages) {
    staticHtml.set(path, render(path));
  }
});

let root: Root | undefined;

beforeEach(() => {
  // A browser starts with an empty cache.
  clearDocCache();
  // jsdom has no canvas; the animations then stay idle.
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
});

afterEach(() => {
  act(() => root?.unmount());
  root = undefined;
  document.body.innerHTML = '';
  delete document.documentElement.dataset.theme;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

/** Opens a static page like a browser and collects what React had to repair. */
async function open(path: string): Promise<{ box: HTMLElement; problems: unknown[] }> {
  const box = document.createElement('div');
  box.innerHTML = staticHtml.get(path) ?? '';
  document.body.append(box);
  adoptStaticDoc(box);
  const problems: unknown[] = [];
  await act(async () => {
    root = hydrateRoot(
      box,
      <StrictMode>
        <MemoryRouter initialEntries={[path]}>
          <App />
        </MemoryRouter>
      </StrictMode>,
      { onRecoverableError: (error) => problems.push(error) },
    );
    await Promise.resolve();
  });
  return { box, problems };
}

describe('static HTML', () => {
  it.each(pages.map((page) => page.path))('has the content of %s, which React takes over unchanged', async (path) => {
    const html = staticHtml.get(path) ?? '';
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(html).not.toContain('Page not found');
    expect(html).not.toContain('Loading…');

    const { box, problems } = await open(path);

    expect(problems).toEqual([]);
    expect(box.querySelectorAll('h1')).toHaveLength(1);
  });

  it('keeps the very same article on screen instead of loading it again', async () => {
    const box = document.createElement('div');
    box.innerHTML = staticHtml.get('/docs/assertions') ?? '';
    document.body.append(box);
    const heading = box.querySelector('h1');
    adoptStaticDoc(box);

    act(() => {
      root = hydrateRoot(
        box,
        <MemoryRouter initialEntries={['/docs/assertions']}>
          <App />
        </MemoryRouter>,
      );
    });

    expect(heading).not.toBeNull();
    expect(box.querySelector('h1')).toBe(heading);
  });

  it('is taken over by a visitor with the dark theme', async () => {
    document.documentElement.dataset.theme = 'dark';
    const { box, problems } = await open('/');
    expect(problems).toEqual([]);
    expect(box.querySelector('[role="switch"]')).toHaveAttribute('aria-checked', 'true');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('shows the current year on a page that was built last year', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(__BUILD_YEAR__ + 1, 5, 1));
    const { box, problems } = await open('/features');
    expect(problems).toEqual([]);
    expect(box.querySelector('.footer__note')).toHaveTextContent(`© ${__BUILD_YEAR__ + 1}`);
  });

  it('leaves the scroll position alone', async () => {
    vi.mocked(window.scrollTo).mockClear();
    await open('/docs/assertions');
    expect(window.scrollTo).not.toHaveBeenCalled();
  });
});

describe('startup', () => {
  it('takes over the HTML only at the address it was made for', () => {
    const element = document.createElement('div');
    expect(hasStaticPage(element, '/')).toBe(false);
    element.dataset.page = '/docs';
    expect(hasStaticPage(element, '/docs')).toBe(true);
    expect(hasStaticPage(element, '/docs/hooks')).toBe(false);
    element.dataset.page = '404';
    expect(hasStaticPage(element, '/404')).toBe(false);
  });

  it('caches the article of a static page, and nothing for other pages', () => {
    const element = document.createElement('div');
    adoptStaticDoc(element);
    expect(docPages.every((page) => getRenderedDoc(page.file) === undefined)).toBe(true);
    element.innerHTML = '<article data-doc="hooks.md"><h1>Hooks</h1></article>';
    adoptStaticDoc(element);
    expect(getRenderedDoc('hooks.md')).toBe('<h1>Hooks</h1>');
  });
});
