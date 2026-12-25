/**
 * Decides how the app starts on the page the browser has loaded: by
 * taking over its static HTML, or by rendering from scratch.
 */
import { primeDocCache } from './docs/render';

/**
 * Whether `root` holds the static HTML of the current address, so React
 * can take it over. It does not on the 404 page, which stands in for any
 * address, nor on the development server, which has no static HTML.
 */
export function hasStaticPage(root: HTMLElement, pathname: string): boolean {
  return root.dataset.page === pathname;
}

/**
 * Hands the documentation article of a static page to the docs cache, so
 * the first render shows it at once instead of replacing it with
 * "Loading…" while the same text is downloaded again.
 */
export function adoptStaticDoc(root: HTMLElement): void {
  const article = root.querySelector<HTMLElement>('article[data-doc]');
  if (article?.dataset.doc !== undefined) {
    primeDocCache(article.dataset.doc, article.innerHTML);
  }
}
