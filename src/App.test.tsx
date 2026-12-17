/**
 * Integration tests for the full application: routing between pages via
 * the navbar (including the animated page transition), the shared
 * layout chrome, page-view logging and scroll restoration on navigation.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { renderWithRouter, captureLogs } from './test/helpers';

// The canvas scenes need a 2D context that jsdom cannot provide; they
// are unit-tested separately in matrixRain.test.ts / MatrixScene.test.tsx
// and wordRain.test.ts / WordRainScene.test.tsx.
vi.mock('./matrix/MatrixScene', () => ({
  MatrixScene: () => <div data-testid="matrix-scene-mock" />,
}));

vi.mock('./wordrain/WordRainScene', () => ({
  WordRainScene: () => <div data-testid="wordrain-scene-mock" />,
}));

/**
 * Ends the exit animation of the page on screen. jsdom does not run CSS
 * animations, so tests fire the `animationend` event that makes
 * PageTransition swap in the page that was navigated to.
 */
function finishPageTransition(): void {
  fireEvent.animationEnd(screen.getByTestId('page-transition'));
}

/** Restore function of the log capture installed per-test. */
let restoreLogs: (() => void) | undefined;

afterEach(() => {
  restoreLogs?.();
  restoreLogs = undefined;
});

describe('focus after navigation', () => {
  it('leaves focus alone on the initial page load', () => {
    renderWithRouter(<App />);
    expect(document.activeElement).toBe(document.body);
  });

  it('moves focus to the new page\'s heading after navigating', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    await user.click(screen.getByRole('link', { name: 'Features' }));
    finishPageTransition();
    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading).toHaveTextContent(/Every feature, built for speed/);
    expect(heading).toHaveFocus();
    // Focusable by script only, so it never joins the tab order...
    expect(heading).toHaveAttribute('tabindex', '-1');
    // ...and only until focus moves on.
    await user.tab();
    await waitFor(() => expect(heading).not.toHaveAttribute('tabindex'));
  });

  it('hands focus to a docs article heading once the article has loaded', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />, '/docs/examples');
    await user.click(screen.getByRole('link', { name: 'CLI Reference' }));
    // The article loads asynchronously; focus waits on <main> meanwhile,
    // then moves to the article's <h1>.
    await screen.findByTestId('doc-cli-reference');
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });
});

describe('App routing', () => {
  it('renders the home page with navbar and footer at /', () => {
    renderWithRouter(<App />);
    // Hero headline proves the home page rendered.
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/zero code/i);
    // Layout chrome is present on every page.
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
    expect(screen.getByText(/free and open source/i)).toBeInTheDocument();
  });

  it('navigates to the Features page through the navbar', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    await user.click(screen.getByRole('link', { name: 'Features' }));
    // The home page stays up while it animates out...
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/zero code/i);
    // ...and the Features page replaces it when that animation ends.
    finishPageTransition();
    expect(
      screen.getByRole('heading', { name: /Every feature, built for speed/ }),
    ).toBeInTheDocument();
  });

  it('navigates to the Download page through the navbar', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    await user.click(screen.getByRole('link', { name: 'Download' }));
    finishPageTransition();
    expect(screen.getByRole('heading', { name: /Download CmdRest/ })).toBeInTheDocument();
  });

  it('renders the docs section at /docs with the introduction document', async () => {
    renderWithRouter(<App />, '/docs');
    expect(screen.getByText('Documentation', { selector: '.page-hero__title' })).toBeInTheDocument();
    // The index route loads and renders the first configured document.
    expect(await screen.findByTestId('doc-introduction')).toBeInTheDocument();
  });

  it('renders a documentation page at /docs/<slug>', async () => {
    renderWithRouter(<App />, '/docs/cli-reference');
    expect(await screen.findByTestId('doc-cli-reference')).toBeInTheDocument();
  });

  it('renders the Examples page at /docs/examples', () => {
    renderWithRouter(<App />, '/docs/examples');
    expect(screen.getByRole('heading', { name: 'Your first test suite' })).toBeInTheDocument();
  });

  it('renders the tutorials section at /tutorials with a coming-soon notice', () => {
    renderWithRouter(<App />, '/tutorials');
    expect(screen.getByRole('heading', { level: 1, name: 'Tutorials coming soon' })).toBeInTheDocument();
    // No tutorials are configured, so the index route shows the placeholder.
    expect(screen.getByTestId('tutorials-coming-soon')).toBeInTheDocument();
  });

  it('shows the 404 page for the removed macOS install tutorial', () => {
    renderWithRouter(<App />, '/tutorials/download-and-install');
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });

  it('navigates to the Tutorials page through the navbar', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    await user.click(screen.getByRole('link', { name: 'Tutorials' }));
    finishPageTransition();
    expect(screen.getByRole('heading', { level: 1, name: 'Tutorials coming soon' })).toBeInTheDocument();
  });

  it('shows the 404 page for unknown paths', () => {
    renderWithRouter(<App />, '/no-such-page');
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });

  it('logs a page view on initial render and on navigation', async () => {
    const { capture, restore } = captureLogs();
    restoreLogs = restore;
    const user = userEvent.setup();
    renderWithRouter(<App />);

    // The initial route is logged as a page view...
    const initialViews = capture.records.filter((record) => record.message === 'page-view');
    expect(initialViews.length).toBeGreaterThanOrEqual(1);
    expect(initialViews[0]?.data).toEqual({ path: '/' });

    // ...and navigating logs the new path.
    await user.click(screen.getByRole('link', { name: 'Docs' }));
    const paths = capture.records
      .filter((record) => record.message === 'page-view')
      .map((record) => (record.data as { path: string }).path);
    expect(paths).toContain('/docs');
  });

  it('scrolls back to the top on route change', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    vi.mocked(window.scrollTo).mockClear();
    await user.click(screen.getByRole('link', { name: 'Features' }));
    // The old page must not jump while it is still animating out.
    expect(window.scrollTo).not.toHaveBeenCalled();
    finishPageTransition();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
  });

  it('switches documentation pages without a transition', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />, '/docs');
    vi.mocked(window.scrollTo).mockClear();
    await user.click(screen.getByRole('link', { name: 'CLI Reference' }));
    expect(screen.getByTestId('page-transition')).toHaveClass('page--enter');
    expect(await screen.findByTestId('doc-cli-reference')).toBeInTheDocument();
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 });
  });
});
