/**
 * Writes `sitemap.xml` and `robots.txt` for search engines into `dist`.
 * Run it after `npm run build`:
 *
 *   npm run sitemap
 */
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { runnerImport } from 'vite';
import type * as Pages from '../src/content/pages.ts';
import type * as StaticHtml from '../src/content/staticHtml.ts';
import { lastRelease } from './releaseData.ts';

const root = resolve(import.meta.dirname, '..');

/** Loads a module of the site, which Node cannot import by itself. */
async function load<T>(file: string): Promise<T> {
  const { module } = await runnerImport<T>(join(root, file), { root, configFile: false, logLevel: 'warn' });
  return module;
}

/** Runs git in the project and returns what it prints. */
export type Git = (...args: string[]) => string;

const runGit: Git = (...args) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

/**
 * When the text of a page was last committed; `undefined` when unknown.
 * In a shallow clone every file seems to have changed in the last commit,
 * so no date is given there.
 */
export function lastCommit(page: Pick<Pages.SitePage, 'sources'>, git: Git = runGit): string | undefined {
  if (page.sources.length === 0) {
    return undefined;
  }
  try {
    if (git('rev-parse', '--is-shallow-repository') !== 'false') {
      return undefined;
    }
    return git('log', '-1', '--format=%cI', '--', ...page.sources) || undefined;
  } catch {
    return undefined;
  }
}

/** When a page last changed: with its last commit or, if it shows releases, a newer release. */
export function lastChange(
  page: Pick<Pages.SitePage, 'sources' | 'showsReleases'>,
  git: Git = runGit,
  release: string | undefined = lastRelease(),
): string | undefined {
  const commit = lastCommit(page, git);
  if (page.showsReleases !== true || release === undefined) {
    return commit;
  }
  return commit !== undefined && Date.parse(commit) > Date.parse(release) ? commit : release;
}

/** Writes both files into `folder`. Returns the number of addresses in the sitemap. */
export async function writeSearchFiles(folder: string): Promise<number> {
  const { sitemapPages } = await load<typeof Pages>('src/content/pages.ts');
  const { robotsTxt, sitemapXml } = await load<typeof StaticHtml>('src/content/staticHtml.ts');
  writeFileSync(join(folder, 'sitemap.xml'), sitemapXml(sitemapPages, (page) => lastChange(page)));
  writeFileSync(join(folder, 'robots.txt'), robotsTxt());
  return sitemapPages.length;
}

if (import.meta.main) {
  const count = await writeSearchFiles(join(root, 'dist'));
  process.stdout.write(`Wrote sitemap.xml with ${String(count)} pages, and robots.txt, to dist.\n`);
}
