/**
 * Document titles per route, so every page has a distinct, descriptive
 * `<title>` (WCAG 2.4.2 Page Titled):
 *
 * - top-level pages: "Features · CmdRest" (from the navigation items, so
 *   a new page added to `navItems` is covered automatically),
 * - pages without a navigation item: "Release notes · CmdRest",
 * - docs and tutorial pages: "Assertions · Docs · CmdRest" (the section
 *   index shows its first page, and is titled after it),
 * - anything the router answers with the 404 page: "Page not found · CmdRest".
 */
import { navItems, site } from './site';
import { EXAMPLES_SLUG, firstDocPage, getDocPage } from '../docs/config';
import { firstTutorialPage, getTutorialPage } from '../tutorials/config';

/** Title of the home page; matches index.html. */
const DEFAULT_TITLE = 'CmdRest — Zero-Code REST API Testing CLI';

/** Pages that are not in the navigation bar, by path. */
const OTHER_PAGES: Readonly<Record<string, string>> = { '/release-notes': 'Release notes' };

/** Title of the 404 page. */
export const NOT_FOUND_TITLE = `Page not found · ${site.name}`;

/**
 * Title of the page at `slug` in a section with its own sidebar pages:
 * `undefined` when there is no such page (the router shows the 404).
 * Without a slug (the section index) it is the first page's title, or
 * none when the section has no pages yet.
 */
function sectionPageTitle(section: string, slug: string | undefined): string | null | undefined {
  if (section === 'docs') {
    if (slug === undefined) return firstDocPage.title;
    if (slug === EXAMPLES_SLUG) return 'Examples';
    return getDocPage(slug)?.title;
  }
  if (section === 'tutorials') {
    if (slug === undefined) return firstTutorialPage?.title ?? null;
    return getTutorialPage(slug)?.title;
  }
  // Other sections have no sub-pages.
  return slug === undefined ? null : undefined;
}

/** The document title for a path, e.g. "Assertions · Docs · CmdRest". */
export function titleForPath(pathname: string): string {
  const [section, slug, ...rest] = pathname.split('/').filter((segment) => segment !== '');
  if (section === undefined) {
    return DEFAULT_TITLE;
  }
  const path = `/${section}`;
  const label = navItems.find((item) => item.path === path)?.label ?? OTHER_PAGES[path];
  if (label === undefined || rest.length > 0) {
    return NOT_FOUND_TITLE;
  }
  const pageTitle = sectionPageTitle(section, slug);
  if (pageTitle === undefined) {
    return NOT_FOUND_TITLE;
  }
  return pageTitle === null
    ? `${label} · ${site.name}`
    : `${pageTitle} · ${label} · ${site.name}`;
}
