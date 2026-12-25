/**
 * Pure functions that turn the built `index.html` and a rendered page
 * into the static files of the site, and that make the files for search
 * engines. `build/prerender.ts` and `build/sitemap.ts` write them.
 */
import { canonicalUrl, SITE_ORIGIN } from './pages';
import type { SitePage } from './pages';
import { NOT_FOUND_TITLE, titleForPath } from './pageTitle';
import { site } from './site';

/** Escapes text for HTML and XML, in elements and attribute values. */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Replaces something `index.html` must contain. When it does not, the
 * build fails instead of publishing pages without it.
 */
function replaceOnce(html: string, pattern: RegExp, replacement: string): string {
  if (!pattern.test(html)) {
    throw new Error(`index.html has nothing that matches ${String(pattern)}`);
  }
  // A function, so `$` in the page's text is not taken as a pattern.
  return html.replace(pattern, () => replacement);
}

/** Tags that describe a page to search engines and link previews. */
function headTags(page: SitePage): string {
  const title = escapeXml(titleForPath(page.path));
  const description = escapeXml(page.description);
  const url = escapeXml(canonicalUrl(page));
  return [
    `<link rel="canonical" href="${url}" />`,
    `<meta name="description" content="${description}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${escapeXml(site.name)}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
  ].join('\n    ');
}

/** Puts the title and the rendered page into `index.html`. */
function withContent(html: string, title: string, id: string, markup: string): string {
  const titled = replaceOnce(html, /<title>[^<]*<\/title>/, `<title>${escapeXml(title)}</title>`);
  // `data-page` tells the browser which address the HTML is for (src/startup.ts).
  return replaceOnce(
    titled,
    /<div id="root"><\/div>/,
    `<div id="root" data-page="${escapeXml(id)}">${markup}</div>`,
  );
}

/** `index.html` with the content, title and description of one page. */
export function pageHtml(html: string, page: SitePage, markup: string): string {
  return replaceOnce(
    withContent(html, titleForPath(page.path), page.path, markup),
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
    headTags(page),
  );
}

/** The page for unknown addresses. It stands in for any address, so it names none. */
export function notFoundHtml(html: string, markup: string): string {
  return withContent(html, NOT_FOUND_TITLE, '404', markup);
}

/** The file GitHub Pages serves for a path: `/docs/hooks` is `docs/hooks.html`. */
export function pageFile(path: string): string {
  return path === '/' ? 'index.html' : `${path.slice(1)}.html`;
}

/** `sitemap.xml`: the address of every page and, when known, its last change. */
export function sitemapXml(
  sitePages: readonly SitePage[],
  lastModified: (page: SitePage) => string | undefined,
): string {
  const entries = sitePages.map((page) => {
    const date = lastModified(page);
    const lastmod = date === undefined ? '' : `\n    <lastmod>${escapeXml(date)}</lastmod>`;
    return `  <url>\n    <loc>${escapeXml(canonicalUrl(page))}</loc>${lastmod}\n  </url>\n`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.join('')}</urlset>
`;
}

/** `robots.txt`: everything may be indexed, and where the sitemap is. */
export function robotsTxt(): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
}
