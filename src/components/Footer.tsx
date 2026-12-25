/**
 * Site footer: brand blurb (with the open-source note) and a column of
 * project links — source code, releases, release notes and documentation.
 *
 * Accessibility: the link column is a navigation landmark named by its
 * visible "Project" heading, and its links are a list (so screen readers
 * announce how many there are). Links that open a new tab say so in
 * their accessible name.
 */
import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { site } from '../content/site';
import { logInteraction } from '../logging';

/** Id of the link column's heading, which also names its landmark. */
const LINKS_HEADING_ID = 'footer-project-links';

/**
 * Visually hidden suffix for links with `target="_blank"` (WCAG 3.2.5).
 * Starts with a comma, not a space: accessible-name computation drops
 * leading whitespace inside the span, which would run the words together
 * ("GitHubopens..."), and a space outside it would show before the
 * sentence's full stop.
 */
function NewTabNotice(): React.JSX.Element {
  return <span className="sr-only">, opens in a new tab</span>;
}

/** The year never changes while a page is open. */
const neverChanges = (): (() => void) => () => undefined;

/**
 * The current year. While React takes over a static page it is the year
 * the page was built, as in its HTML; a page built last year then shows
 * the new one.
 */
function useCurrentYear(): number {
  return useSyncExternalStore(
    neverChanges,
    () => new Date().getFullYear(),
    () => __BUILD_YEAR__,
  );
}

/** The site-wide footer. */
export function Footer(): React.JSX.Element {
  const year = useCurrentYear();

  /** Logs clicks on outbound footer links. */
  const handleClick = (target: string): void => {
    logInteraction('outbound-click', { target: `footer-${target}` });
  };

  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div>
          <div className="footer__brand">{site.name}</div>
          <p className="footer__note">
            {site.name} is a free and open source project. The full source code is available on{' '}
            <a href={site.links.sourceCode} target="_blank" rel="noreferrer" onClick={() => handleClick('github')}>
              GitHub
              <NewTabNotice />
            </a>
            . © {year} {site.name}.
          </p>
        </div>
        <nav className="footer__nav" aria-labelledby={LINKS_HEADING_ID}>
          <h2 className="footer__heading" id={LINKS_HEADING_ID}>
            Project
          </h2>
          {/* role="list": Safari drops list semantics when list-style is none. */}
          <ul className="footer__links" role="list">
            <li>
              <a href={site.links.sourceCode} target="_blank" rel="noreferrer" onClick={() => handleClick('source')}>
                Source code
                <NewTabNotice />
              </a>
            </li>
            <li>
              <a href={site.links.releases} rel="noreferrer" onClick={() => handleClick('releases')}>
                Releases &amp; downloads
              </a>
            </li>
            <li>
              <Link to="/release-notes" onClick={() => handleClick('release-notes')}>
                Release notes
              </Link>
            </li>
            <li>
              <Link to="/docs" onClick={() => handleClick('docs')}>
                Documentation
              </Link>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
