/** Runs the real build of the site, as the deploy workflow does, and checks its files. */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { build } from 'vite';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { canonicalUrl, pages, sitemapPages } from '../src/content/pages';
import { titleForPath } from '../src/content/pageTitle';
import { navItems } from '../src/content/site';
import { pageFile, pageHtml } from '../src/content/staticHtml';
import { docNavItems, docPages } from '../src/docs/config';
import { sampleData } from '../src/test/releases';
import { prerender } from './prerender';
import { lastChange, lastCommit, writeSearchFiles } from './sitemap';

const root = resolve(import.meta.dirname, '..');

describe('the static site', () => {
  let folder = '';
  let releases = '';
  let count = 0;
  const read = (file: string): string => readFileSync(join(folder, file), 'utf8');
  const open = (file: string): Document => new DOMParser().parseFromString(read(file), 'text/html');
  const meta = (page: Document, key: string): string | null | undefined =>
    page.querySelector(`meta[name="${key}"], meta[property="${key}"]`)?.getAttribute('content');

  beforeAll(async () => {
    folder = mkdtempSync(join(tmpdir(), 'cmdrest-site-'));
    releases = mkdtempSync(join(tmpdir(), 'cmdrest-releases-'));
    const file = join(releases, 'releases.json');
    writeFileSync(file, JSON.stringify(sampleData));
    vi.stubEnv('CMDREST_RELEASES_FILE', file);
    await build({
      root,
      configFile: join(root, 'vite.config.ts'),
      logLevel: 'silent',
      build: { outDir: folder, emptyOutDir: true },
    });
    count = await prerender(folder);
    await writeSearchFiles(folder);
  }, 60_000);

  afterAll(() => {
    vi.unstubAllEnvs();
    rmSync(folder, { recursive: true, force: true });
    rmSync(releases, { recursive: true, force: true });
  });

  it('has a file for every page with its text, title, description and address', () => {
    expect(count).toBe(pages.length);
    for (const page of pages) {
      const html = open(pageFile(page.path));
      expect(html.title, page.path).toBe(titleForPath(page.path));
      expect(html.title, page.path).not.toContain('not found');
      expect(html.querySelectorAll('meta[name="description"]'), page.path).toHaveLength(1);
      expect(meta(html, 'description'), page.path).toBe(page.description);
      expect(meta(html, 'og:title'), page.path).toBe(html.title);
      expect(html.querySelector('link[rel="canonical"]')?.getAttribute('href'), page.path).toBe(canonicalUrl(page));
      expect(html.querySelectorAll('h1'), page.path).toHaveLength(1);
      expect(html.getElementById('root')?.dataset.page, page.path).toBe(page.path);
    }
  });

  it('has the whole text of every documentation page', () => {
    for (const doc of docPages) {
      const article = open(`docs/${doc.slug}.html`).querySelector('article.markdown');
      expect(article?.querySelector('h1'), doc.slug).not.toBeNull();
      expect(article?.textContent.length, doc.slug).toBeGreaterThan(500);
    }
  });

  it('has the direct downloads and the notes of every release', () => {
    const links = [...open('download.html').querySelectorAll('.download-card a')].map((link) => link.getAttribute('href'));
    const { macos, windows, linux } = sampleData.downloads;
    expect(links).toEqual([macos?.url, windows?.url, linux?.url]);
    const page = open('release-notes.html');
    for (const { version } of sampleData.notes) {
      expect(page.getElementById(`v${version}`)?.textContent).toBe(`Version ${version}`);
    }
    expect(read('sitemap.xml')).toContain(
      '<loc>https://cmdrest.com/release-notes</loc>\n    <lastmod>2030-02-03T10:00:00Z</lastmod>',
    );
  });

  it('covers every page of the navigation, and links only to pages and files that exist', () => {
    const paths = new Set(pages.map((page) => page.path));
    for (const { path } of [...navItems, ...docNavItems]) {
      expect(paths, path).toContain(path);
    }
    for (const page of pages) {
      const html = open(pageFile(page.path));
      for (const link of html.querySelectorAll('a[href^="/"]')) {
        const target = (link.getAttribute('href') ?? '').replace(/#.*/, '');
        expect(paths, `${page.path} links to ${target}`).toContain(target);
      }
      for (const element of html.querySelectorAll('script[src], img[src], link[href^="/"]')) {
        const file = element.getAttribute('src') ?? element.getAttribute('href') ?? '';
        if (!file.startsWith('data:')) {
          expect(existsSync(join(folder, file)), `${page.path} loads ${file}`).toBe(true);
        }
      }
    }
  });

  it('has a 404 page without an address of its own', () => {
    const page = open('404.html');
    expect(page.querySelector('h1')?.textContent).toBe('Page not found');
    expect(page.querySelector('link[rel="canonical"]')).toBeNull();
    // It used to redirect to the home page.
    expect(read('404.html')).not.toContain('l.replace(');
  });

  it('has a sitemap without duplicates and empty pages, and a robots.txt that points to it', () => {
    const addresses = [...read('sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1]);
    expect(addresses).toEqual(sitemapPages.map((page) => canonicalUrl(page)));
    expect(new Set(addresses).size).toBe(addresses.length);
    expect(addresses).not.toContain('https://cmdrest.com/docs/introduction');
    expect(addresses).not.toContain('https://cmdrest.com/tutorials');
    expect(read('robots.txt')).toContain('Sitemap: https://cmdrest.com/sitemap.xml');
    expect(existsSync(join(folder, '.nojekyll'))).toBe(true);
  });

  it('refuses to run twice, and leaves nothing behind', async () => {
    await expect(prerender(folder)).rejects.toThrow('build:static');
    expect(readdirSync(root).filter((name) => name.startsWith('.prerender-'))).toEqual([]);
  });
});

describe('page descriptions', () => {
  it('are different on every page and short enough for search results', () => {
    const own = pages.filter((page) => page.canonicalPath === undefined);
    expect(new Set(own.map((page) => page.description)).size).toBe(own.length);
    for (const page of own) {
      expect(page.description.length, page.path).toBeLessThanOrEqual(170);
    }
  });

  it('are dated by files that exist', () => {
    for (const file of pages.flatMap((page) => page.sources)) {
      expect(existsSync(join(root, file)), file).toBe(true);
    }
  });
});

describe('pageHtml', () => {
  it('escapes text, and stops when index.html is not as expected', () => {
    const page = { path: '/features', description: 'a "b" <c> $& d', sources: [] };
    const html = '<title>x</title><meta name="description" content="y" /><div id="root"></div>';
    expect(pageHtml(html, page, '<p>$&</p>')).toContain('content="a &quot;b&quot; &lt;c&gt; $&amp; d"');
    expect(pageHtml(html, page, '<p>$&</p>')).toContain('<p>$&</p></div>');
    expect(() => pageHtml('<html></html>', page, '')).toThrow('index.html has nothing');
  });
});

describe('lastChange', () => {
  const git = (command: string): string => (command === 'log' ? '2026-05-05T00:00:00+02:00' : 'false');
  const page = { sources: ['a.tsx'], showsReleases: true };

  it('is the later of the last commit and the newest release', () => {
    expect(lastChange(page, git, '2026-06-01T00:00:00Z')).toBe('2026-06-01T00:00:00Z');
    expect(lastChange(page, git, '2026-04-01T00:00:00Z')).toBe('2026-05-05T00:00:00+02:00');
  });

  it('ignores releases on other pages, and commits on a page without files', () => {
    expect(lastChange({ sources: ['a.tsx'] }, git, '2026-06-01T00:00:00Z')).toBe('2026-05-05T00:00:00+02:00');
    expect(lastChange({ sources: [], showsReleases: true }, git, '2026-04-01T00:00:00Z')).toBe('2026-04-01T00:00:00Z');
    expect(lastChange({ sources: [], showsReleases: true }, git)).toBeUndefined();
  });
});

describe('lastCommit', () => {
  const page = { sources: ['a.md'] };

  it('is the date git gives', () => {
    expect(lastCommit(page, (command) => (command === 'log' ? '2026-01-02T03:04:05Z' : 'false'))).toBe(
      '2026-01-02T03:04:05Z',
    );
  });

  it('is unknown in a shallow clone, for new files and without git', () => {
    expect(lastCommit(page, () => 'true')).toBeUndefined();
    expect(lastCommit(page, (command) => (command === 'log' ? '' : 'false'))).toBeUndefined();
    expect(
      lastCommit(page, () => {
        throw new Error('no git');
      }),
    ).toBeUndefined();
  });
});
