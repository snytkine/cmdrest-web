/**
 * Configuration of the documentation section (`/docs`).
 *
 * Each entry maps a navigation page (URL slug + sidebar title) to the
 * markdown document in this directory that the page renders. Adding a
 * new doc is a two-step change: drop the `.md` file here and add one
 * entry to {@link docPages}. The build then also makes its static HTML
 * page and sitemap entry.
 */

/** One documentation page backed by a markdown file. */
export interface DocPageConfig {
  /** URL segment of the page: `/docs/<slug>`. */
  readonly slug: string;
  /** Title shown in the sidebar navigation and the browser. */
  readonly title: string;
  /** One or two sentences for search results and link previews. */
  readonly description: string;
  /** Markdown file (relative to `src/docs/`) rendered on the page. */
  readonly file: string;
}

/** The page shown at `/docs` itself (also first in the sidebar). */
export const firstDocPage: DocPageConfig = {
  slug: 'introduction',
  title: 'Introduction',
  description:
    'What CmdRest is and what it can do: run HTTP API test suites written in YAML from the command line, with templating, assertions and reports.',
  file: 'index.md',
};

/** Ordered list of markdown-backed documentation pages. */
export const docPages: readonly DocPageConfig[] = [
  firstDocPage,
  {
    slug: 'getting-started',
    title: 'Getting Started',
    description:
      'Install CmdRest from a pre-built binary or build it from source, then run your first API test suite.',
    file: 'getting-started.md',
  },
  {
    slug: 'test-suite-configuration',
    title: 'Test Suite Configuration',
    description:
      'Reference for the YAML format of a CmdRest test suite: top-level fields, HTTP requests, clients and assertions.',
    file: 'test-suite-configuration.md',
  },
  {
    slug: 'custom-ssl-certificates',
    title: 'Custom SSL Certificates',
    description:
      'Test HTTPS servers that use self-signed certificates, a private certificate authority or mutual TLS (mTLS) with CmdRest.',
    file: 'custom-ssl-certificates.md',
  },
  {
    slug: 'handling-http-redirects',
    title: 'Handling HTTP Redirects',
    description:
      'Choose whether CmdRest follows HTTP 3xx redirects, and how to test the redirect response itself.',
    file: 'handling-http-redirects.md',
  },
  {
    slug: 'requests-through-a-proxy',
    title: 'Requests Through a Proxy',
    description:
      'Send CmdRest requests through an HTTP proxy, configured per client or with the standard proxy environment variables.',
    file: 'requests-through-a-proxy.md',
  },
  {
    slug: 'test-chaining',
    title: 'Test Chaining',
    description:
      'Save values from one API response, use them in later tests, and declare which tests depend on each other.',
    file: 'test-chaining.md',
  },
  {
    slug: 'lifecycle-hooks',
    title: 'Lifecycle Hooks',
    description:
      'Run scripts or web calls at defined points of a CmdRest test run, for example to seed a database or send a notification.',
    file: 'hooks.md',
  },
  {
    slug: 'assertions',
    title: 'Assertions',
    description:
      'All CmdRest assertions, with examples: status codes, headers, response bodies, JSONPath, JSON Schema and more.',
    file: 'assertions.md',
  },
  {
    slug: 'templating',
    title: 'Templating',
    description:
      'Use template expressions in CmdRest YAML files to insert variables, environment values and generated data into requests.',
    file: 'templating.md',
  },
  {
    slug: 'cli-reference',
    title: 'CLI Reference',
    description:
      'Every CmdRest command and option, with syntax and examples.',
    file: 'cli-reference.md',
  },
  {
    slug: 'environment-variables',
    title: 'Environment Variables',
    description:
      'Environment variables that control CmdRest, including debug logging to a file.',
    file: 'environment-variables.md',
  },
  {
    slug: 'html-report',
    title: 'HTML Report',
    description:
      'Generate a self-contained HTML report of a CmdRest test run with statistics, requests, responses and failures.',
    file: 'html-report.md',
  },
  {
    slug: 'schema-support',
    title: 'Schema Support',
    description:
      'Use the CmdRest JSON Schema in your editor for validation, autocompletion and help while you write test suites.',
    file: 'schema-support.md',
  },
  {
    slug: 'version-check',
    title: 'Version Check',
    description:
      'How CmdRest checks for a newer release and where it tells you about it.',
    file: 'version-check.md',
  },
];

/** Slug of the special Examples page (rendered by a React component). */
export const EXAMPLES_SLUG = 'examples';

/** A sidebar navigation entry (markdown page or the Examples page). */
export interface DocNavItem {
  /** Router path of the entry. */
  readonly path: string;
  /** Visible label in the sidebar. */
  readonly title: string;
}

/**
 * Sidebar navigation: every configured markdown page, in order, followed
 * by the Examples page. The first page is served at `/docs` itself.
 */
export const docNavItems: readonly DocNavItem[] = [
  ...docPages.map((page, index) => ({
    path: index === 0 ? '/docs' : `/docs/${page.slug}`,
    title: page.title,
  })),
  { path: `/docs/${EXAMPLES_SLUG}`, title: 'Examples' },
];

/** Looks up a documentation page by its URL slug. */
export function getDocPage(slug: string): DocPageConfig | undefined {
  return docPages.find((page) => page.slug === slug);
}

/** Looks up the slug of the page that renders the given markdown file. */
export function getSlugForFile(file: string): string | undefined {
  return docPages.find((page) => page.file === file)?.slug;
}
