/**
 * Application shell shared by every page: decorative background, sticky
 * navbar, the routed page content (passed as children) and the footer.
 *
 * Accessibility: the first focusable element is a "Skip to main
 * content" link, `<main>` is the link's target, and the document title
 * follows the current page so screen-reader users hear where they are.
 *
 * The layout also logs every navigation as a page view. Scrolling back
 * to the top on route change is handled by {@link PageTransition}, which
 * knows when the new page is actually swapped in.
 */
import { useEffect } from 'react';
import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { titleForPath } from '../content/pageTitle';
import { usePageMetadata } from '../hooks/usePageMetadata';
import { NavBar } from './NavBar';
import { Footer } from './Footer';
import { TechBackground } from './TechBackground';
import { logPageView } from '../logging';
import { MAIN_CONTENT_ID, focusMainContent } from './focusPageHeading';

interface LayoutProps {
  /** The routed page content rendered between navbar and footer. */
  readonly children: ReactNode;
}

/** The shared page chrome around all routed pages. */
export function Layout({ children }: LayoutProps): React.JSX.Element {
  const location = useLocation();

  // Keep the document title in step with the route (WCAG 2.4.2).
  useEffect(() => {
    document.title = titleForPath(location.pathname);
  }, [location.pathname]);
  usePageMetadata(location.pathname);

  /**
   * Moves focus into <main>: in-page anchors alone do not do that in an
   * SPA. <main> is made focusable only for this (see focusPageHeading.ts).
   */
  const handleSkip = (event: React.MouseEvent<HTMLAnchorElement>): void => {
    event.preventDefault();
    focusMainContent();
    document.getElementById(MAIN_CONTENT_ID)?.scrollIntoView?.();
  };

  // Record every route change (pathname is the dependency) in the
  // logging framework.
  useEffect(() => {
    logPageView(location.pathname);
  }, [location.pathname]);

  return (
    <>
      <a className="skip-link" href={`#${MAIN_CONTENT_ID}`} onClick={handleSkip}>
        Skip to main content
      </a>
      <TechBackground />
      <div className="app-shell">
        <NavBar />
        <main id={MAIN_CONTENT_ID} className="app-shell__main">
          {children}
        </main>
        <Footer />
      </div>
    </>
  );
}
