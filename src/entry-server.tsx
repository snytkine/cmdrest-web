/**
 * What `build/prerender.ts` needs of the site to write its static pages.
 * Built for Node, never part of the browser bundle.
 */
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { App } from './App';
import { docPages } from './docs/config';
import { renderDoc } from './docs/render';

export { pages } from './content/pages';
export { notFoundHtml, pageFile, pageHtml } from './content/staticHtml';

/**
 * Loads every documentation page. Rendering is synchronous, so without
 * this the docs pages would only say "Loading…".
 */
export async function loadDocs(): Promise<void> {
  await Promise.all(docPages.map((page) => renderDoc(page.file)));
}

/** The HTML of the page at `path`, as the browser first shows it. */
export function render(path: string): string {
  return renderToString(
    <StaticRouter location={path}>
      <App />
    </StaticRouter>,
  );
}
