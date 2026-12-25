/**
 * Turns the built app in `dist` into static pages: an HTML file with the
 * full text of every page, and `404.html`.
 * Run it after `npm run build`:
 *
 *   npm run prerender
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';
import type * as ServerEntry from '../src/entry-server.tsx';

const root = resolve(import.meta.dirname, '..');

/** Builds the app for Node and loads it with all documents. The build is deleted again. */
async function loadSite(): Promise<typeof ServerEntry> {
  // Inside the project, so the build finds the packages it imports.
  const folder = mkdtempSync(join(root, '.prerender-'));
  try {
    await build({
      root,
      configFile: join(root, 'vite.config.ts'),
      logLevel: 'warn',
      build: { ssr: 'src/entry-server.tsx', outDir: folder, copyPublicDir: false },
    });
    const site = (await import(pathToFileURL(join(folder, 'entry-server.js')).href)) as typeof ServerEntry;
    // Every document is a file of its own that is read on first use, so before the build is deleted.
    await site.loadDocs();
    return site;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

/** Writes the static files into `folder`, which holds the built app. Returns the number of pages. */
export async function prerender(folder: string): Promise<number> {
  const html = readFileSync(join(folder, 'index.html'), 'utf8');
  if (!html.includes('<div id="root"></div>')) {
    throw new Error('index.html has its text already. Run "npm run build:static" to start afresh.');
  }
  const site = await loadSite();

  for (const page of site.pages) {
    const file = join(folder, site.pageFile(page.path));
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, site.pageHtml(html, page, site.render(page.path)));
  }
  writeFileSync(join(folder, '404.html'), site.notFoundHtml(html, site.render('/404')));
  return site.pages.length;
}

if (import.meta.main) {
  const count = await prerender(join(root, 'dist'));
  process.stdout.write(`Wrote ${String(count)} static pages and 404.html to dist.\n`);
}
