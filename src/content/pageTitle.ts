/**
 * Document titles per route, so every page has a distinct, descriptive
 * `<title>` (WCAG 2.4.2 Page Titled). Titles come from the navigation
 * items, so a new page added to `navItems` is covered automatically.
 */
import { navItems, site } from './site';

/** Title of the home page (and fallback for unknown routes); matches index.html. */
const DEFAULT_TITLE = 'CmdRest — Zero-Code REST API Testing CLI';

/** The document title for a path: "Features · CmdRest", or just the site title on the home page. */
export function titleForPath(pathname: string): string {
  const section = `/${pathname.split('/')[1] ?? ''}`;
  const item = navItems.find((candidate) => candidate.path === section && section !== '/');
  return item ? `${item.label} · ${site.name}` : DEFAULT_TITLE;
}
