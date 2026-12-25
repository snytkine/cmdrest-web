/**
 * Keeps the description and canonical address in `<head>` right while
 * the visitor moves between pages: the static HTML only has those of the
 * page that was opened first.
 */
import { useEffect } from 'react';
import { canonicalUrl, findPage } from '../content/pages';

/** Updates `<head>` for the page at `pathname`. */
export function usePageMetadata(pathname: string): void {
  useEffect(() => {
    const page = findPage(pathname);
    let canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (page === undefined) {
      // The 404 page has no address of its own.
      canonical?.remove();
      return;
    }
    if (canonical === null) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.append(canonical);
    }
    canonical.href = canonicalUrl(page);
    document.head
      .querySelector('meta[name="description"]')
      ?.setAttribute('content', page.description);
  }, [pathname]);
}
