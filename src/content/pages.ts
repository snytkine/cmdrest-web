/**
 * Every page of the site, with what search engines and link previews are
 * told about it.
 *
 * The build writes a static HTML file for each page listed here (see
 * `build/prerender.ts`) and an entry in `sitemap.xml`. A page that is
 * missing from this list is only reachable through the 404 page, which
 * search engines ignore. Docs pages and tutorials are added
 * automatically from their own configuration.
 */
import { docPages, EXAMPLES_SLUG, firstDocPage } from '../docs/config';
import { firstTutorialPage, tutorialPages } from '../tutorials/config';

/** Address the site is served from (GitHub redirects `www.` to it). */
export const SITE_ORIGIN = 'https://cmdrest.com';

/** One page of the site. */
export interface SitePage {
  /** Router path of the page. */
  readonly path: string;
  /** One or two sentences for search results; different on every page. */
  readonly description: string;
  /** Files with the page's text: their last commit dates it in the sitemap. */
  readonly sources: readonly string[];
  /**
   * Set on a second address of the same page: the address search engines
   * should use instead. Such a page is left out of the sitemap.
   */
  readonly canonicalPath?: string;
  /** The page shows the releases of cmd-rest, so a new release changes it. */
  readonly showsReleases?: boolean;
  /** The page has no content yet, so the sitemap leaves it out. */
  readonly comingSoon?: boolean;
}

/** All pages, in navigation order. */
export const pages: readonly SitePage[] = [
  {
    path: '/',
    description:
      'CmdRest — a blazing-fast, zero-code command line tool for testing REST APIs. ' +
      'Define test suites in YAML, run them anywhere: macOS, Windows and Linux.',
    sources: ['src/pages/HomePage.tsx', 'src/content/site.ts', 'src/content/features.ts', 'src/content/snippets.ts'],
  },
  {
    path: '/features',
    description:
      'Everything CmdRest can do: zero-code YAML test suites, assertions, templating, test chaining, ' +
      'HTML reports and CI/CD-ready execution.',
    sources: ['src/pages/FeaturesPage.tsx', 'src/content/features.ts'],
  },
  {
    path: '/download',
    description:
      'Download CmdRest for macOS, Windows or Linux: a single native binary for testing REST APIs, ' +
      'with no Java or other runtime to install.',
    sources: ['src/pages/DownloadPage.tsx', 'src/content/downloads.ts'],
    showsReleases: true,
  },
  {
    path: '/release-notes',
    description:
      'What is new in each version of CmdRest, the command line tool for testing REST APIs: ' +
      'new features, bug fixes and breaking changes.',
    // Dated by the newest release alone.
    sources: [],
    showsReleases: true,
  },
  {
    path: '/docs',
    description: firstDocPage.description,
    sources: [`src/docs/${firstDocPage.file}`],
  },
  // Links between documents use the slug of the first page as well.
  ...docPages.map((page) => ({
    path: `/docs/${page.slug}`,
    description: page.description,
    sources: [`src/docs/${page.file}`],
    ...(page === firstDocPage ? { canonicalPath: '/docs' } : {}),
  })),
  {
    path: `/docs/${EXAMPLES_SLUG}`,
    description: 'Your first CmdRest test suite: a complete YAML example that you can save and run.',
    sources: ['src/pages/DocExamplesPage.tsx', 'src/content/snippets.ts'],
  },
  {
    path: '/tutorials',
    description: 'Step-by-step tutorials for CmdRest, the command line tool for testing REST APIs.',
    sources: ['src/pages/TutorialsPage.tsx', 'src/tutorials'],
    comingSoon: firstTutorialPage === undefined,
  },
  ...tutorialPages.map((page) => ({
    path: `/tutorials/${page.slug}`,
    description: page.description,
    sources: ['src/tutorials'],
    ...(page === firstTutorialPage ? { canonicalPath: '/tutorials' } : {}),
  })),
];

/** The pages search engines are told about. */
export const sitemapPages: readonly SitePage[] = pages.filter(
  (page) => page.canonicalPath === undefined && page.comingSoon !== true,
);

/** Looks up a page by path; a slash at the end is ignored, as the router does. */
export function findPage(pathname: string): SitePage | undefined {
  const path = pathname.replace(/(.)\/+$/, '$1');
  return pages.find((page) => page.path === path);
}

/** The full address of a page that search engines should use. */
export function canonicalUrl(page: SitePage): string {
  return `${SITE_ORIGIN}${page.canonicalPath ?? page.path}`;
}
