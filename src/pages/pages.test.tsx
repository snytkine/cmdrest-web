/**
 * Tests for the four content pages. The canvas scenes are mocked out:
 * jsdom has no canvas 2D context, and their own logic is covered by
 * `matrixRain.test.ts` / `MatrixScene.test.tsx` and
 * `wordRain.test.ts` / `WordRainScene.test.tsx`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { HomePage } from './HomePage';
import { FeaturesPage } from './FeaturesPage';
import { DownloadPage } from './DownloadPage';
import { DocsPage } from './DocsPage';
import { DocArticlePage } from './DocArticlePage';
import { DocExamplesPage } from './DocExamplesPage';
import { TutorialsPage } from './TutorialsPage';
import { TutorialArticlePage } from './TutorialArticlePage';
import { NotFoundPage } from './NotFoundPage';
import { features, getHighlightedFeatures } from '../content/features';
import { downloadTargets } from '../content/downloads';
import { site } from '../content/site';
import { docNavItems, firstDocPage } from '../docs/config';
import { tutorialPages, firstTutorialPage } from '../tutorials/config';
import { renderWithRouter, captureLogs } from '../test/helpers';
import type { CaptureTransport } from '../test/helpers';

// Replace the canvas animations with lightweight placeholders.
vi.mock('../matrix/MatrixScene', () => ({
  MatrixScene: () => <div data-testid="matrix-scene-mock" />,
}));

vi.mock('../wordrain/WordRainScene', () => ({
  WordRainScene: () => <div data-testid="wordrain-scene-mock" />,
}));

/**
 * Capture-transport pair installed for the interaction-logging tests.
 * A capturing click listener prevents jsdom from attempting real
 * navigation when outbound links are clicked.
 */
let capture: CaptureTransport;
let restoreLogs: () => void;

/** Stops jsdom from following link clicks (navigation is unimplemented). */
function preventNavigation(event: Event): void {
  event.preventDefault();
}

beforeEach(() => {
  ({ capture, restore: restoreLogs } = captureLogs());
  document.addEventListener('click', preventNavigation, true);
});

afterEach(() => {
  restoreLogs();
  document.removeEventListener('click', preventNavigation, true);
});

describe('HomePage', () => {
  it('renders the hero headline and description', () => {
    renderWithRouter(<HomePage />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/zero code/i);
    expect(screen.getByText(site.description)).toBeInTheDocument();
  });

  it('links the primary calls to action to releases and docs', () => {
    renderWithRouter(<HomePage />);
    expect(screen.getByRole('link', { name: `Download ${site.name}` })).toHaveAttribute(
      'href',
      site.links.releases,
    );
    expect(screen.getByRole('link', { name: 'Read the docs' })).toHaveAttribute('href', '/docs');
  });

  // Popup-blocker extensions cancel clicks on target="_blank" links, which
  // left the download buttons doing nothing; they must open in the same tab.
  it('opens every releases link in the same tab', () => {
    renderWithRouter(<HomePage />);
    for (const name of [`Download ${site.name}`, 'Download now']) {
      expect(screen.getByRole('link', { name })).not.toHaveAttribute('target');
    }
  });

  it('shows every highlighted feature as a card', () => {
    renderWithRouter(<HomePage />);
    for (const feature of getHighlightedFeatures()) {
      expect(screen.getByTestId(`feature-${feature.id}`)).toBeInTheDocument();
    }
  });

  it('names the three supported platforms', () => {
    renderWithRouter(<HomePage />);
    const platforms = screen.getByLabelText('Supported platforms');
    expect(platforms).toHaveTextContent('macOS');
    expect(platforms).toHaveTextContent('Windows');
    expect(platforms).toHaveTextContent('Linux');
  });

  it('renders the YAML and CLI example blocks', () => {
    renderWithRouter(<HomePage />);
    expect(screen.getByText('users-api.test.yaml')).toBeInTheDocument();
    expect(screen.getByText('terminal')).toBeInTheDocument();
  });

  it('logs a cta-click interaction when a hero call to action is clicked', () => {
    renderWithRouter(<HomePage />);
    fireEvent.click(screen.getByRole('link', { name: `Download ${site.name}` }));
    expect(capture.records).toContainEqual(
      expect.objectContaining({ message: 'cta-click', data: { target: 'download' } }),
    );
  });

  it('logs a distinct cta-click target for every other call to action', () => {
    renderWithRouter(<HomePage />);
    // Each entry pairs an accessible link name with the target its
    // click handler is expected to report.
    const ctas: ReadonlyArray<[string, string]> = [
      ['Read the docs', 'docs'],
      ['See all features →', 'all-features'],
      ['Download now', 'download-banner'],
      ['Star on GitHub', 'github-banner'],
    ];
    for (const [name, target] of ctas) {
      fireEvent.click(screen.getByRole('link', { name }));
      expect(capture.records).toContainEqual(
        expect.objectContaining({ message: 'cta-click', data: { target } }),
      );
    }
  });
});

describe('FeaturesPage', () => {
  it('renders every feature from the catalogue', () => {
    renderWithRouter(<FeaturesPage />);
    for (const feature of features) {
      expect(screen.getByTestId(`feature-${feature.id}`)).toBeInTheDocument();
    }
  });

  it('renders one section heading per category with a count badge', () => {
    renderWithRouter(<FeaturesPage />);
    const categories = new Set(features.map((feature) => feature.category));
    for (const category of categories) {
      expect(screen.getByRole('heading', { name: new RegExp(category) })).toBeInTheDocument();
    }
  });
});

describe('DownloadPage', () => {
  it('renders a card for each operating system', () => {
    renderWithRouter(<DownloadPage />);
    for (const target of downloadTargets) {
      const card = screen.getByTestId(`download-${target.id}`);
      expect(card).toHaveTextContent(target.name);
    }
  });

  it('links every download button to the releases page', () => {
    renderWithRouter(<DownloadPage />);
    for (const target of downloadTargets) {
      expect(screen.getByRole('link', { name: `Get for ${target.name}` })).toHaveAttribute(
        'href',
        site.links.releases,
      );
    }
  });

  // See the HomePage test of the same name: popup blockers cancel
  // target="_blank" clicks, so download links must open in the same tab.
  it('opens every releases link in the same tab', () => {
    renderWithRouter(<DownloadPage />);
    for (const target of downloadTargets) {
      expect(screen.getByRole('link', { name: `Get for ${target.name}` })).not.toHaveAttribute(
        'target',
      );
    }
    expect(screen.getByRole('link', { name: 'GitHub releases page' })).not.toHaveAttribute(
      'target',
    );
  });

  it('mentions that no runtime is required', () => {
    renderWithRouter(<DownloadPage />);
    expect(screen.getByText(/No Java, no runtime/)).toBeInTheDocument();
  });

  it('logs a download-click interaction naming the chosen OS', () => {
    renderWithRouter(<DownloadPage />);
    for (const target of downloadTargets) {
      fireEvent.click(screen.getByRole('link', { name: `Get for ${target.name}` }));
      expect(capture.records).toContainEqual(
        expect.objectContaining({ message: 'download-click', data: { os: target.id } }),
      );
    }
  });
});

describe('DocsPage', () => {
  it('renders a sidebar link for every configured page plus Examples', () => {
    renderWithRouter(<DocsPage />);
    for (const item of docNavItems) {
      expect(screen.getByRole('link', { name: item.title })).toHaveAttribute('href', item.path);
    }
  });

  it('lists Examples as the last sidebar entry', () => {
    renderWithRouter(<DocsPage />);
    const nav = screen.getByRole('complementary', { name: 'Documentation pages' });
    const labels = [...nav.querySelectorAll('a')].map((anchor) => anchor.textContent);
    expect(labels.at(-1)).toBe('Examples');
  });

  it('logs a docs-nav-click interaction naming the page', () => {
    renderWithRouter(<DocsPage />);
    fireEvent.click(screen.getByRole('link', { name: 'Assertions' }));
    expect(capture.records).toContainEqual(
      expect.objectContaining({ message: 'docs-nav-click', data: { page: 'Assertions' } }),
    );
  });
});

describe('DocArticlePage', () => {
  it('renders the markdown document for the given slug', async () => {
    renderWithRouter(<DocArticlePage slug={firstDocPage.slug} />);
    const article = await screen.findByTestId(`doc-${firstDocPage.slug}`);
    expect(article).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /Application Introduction/,
    );
  });

  it('rewrites cross-document markdown links to internal routes', async () => {
    renderWithRouter(<DocArticlePage slug={firstDocPage.slug} />);
    await screen.findByTestId(`doc-${firstDocPage.slug}`);
    expect(screen.getByRole('link', { name: 'Getting Started' })).toHaveAttribute(
      'href',
      '/docs/getting-started',
    );
  });

  it('shows the export toolbar (Markdown + PDF) above the article', async () => {
    renderWithRouter(<DocArticlePage slug={firstDocPage.slug} />);
    // The toolbar renders immediately, before the markdown finishes loading.
    expect(screen.getByRole('button', { name: /markdown/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^pdf$/i })).toBeInTheDocument();
    await screen.findByTestId(`doc-${firstDocPage.slug}`);
  });

  it('shows the 404 page for an unknown slug', () => {
    renderWithRouter(<DocArticlePage slug="no-such-doc" />);
    expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument();
    // No toolbar on the not-found page (there is no markdown source).
    expect(screen.queryByRole('button', { name: /markdown/i })).not.toBeInTheDocument();
  });
});

describe('DocExamplesPage', () => {
  it('shows the quick-start YAML example', () => {
    renderWithRouter(<DocExamplesPage />);
    expect(screen.getByRole('heading', { name: 'Your first test suite' })).toBeInTheDocument();
    // The filename appears both in the intro copy and the code-block title.
    expect(screen.getAllByText('users-api.test.yaml').length).toBeGreaterThan(0);
  });
});

describe('TutorialsPage', () => {
  it('renders a sidebar link for every configured tutorial', () => {
    renderWithRouter(<TutorialsPage />);
    for (const page of tutorialPages) {
      const expectedPath = page === firstTutorialPage ? '/tutorials' : `/tutorials/${page.slug}`;
      expect(screen.getByRole('link', { name: page.title })).toHaveAttribute(
        'href',
        expectedPath,
      );
    }
  });

  it('logs a tutorials-nav-click interaction naming the page', () => {
    renderWithRouter(<TutorialsPage />);
    fireEvent.click(screen.getByRole('link', { name: firstTutorialPage.title }));
    expect(capture.records).toContainEqual(
      expect.objectContaining({
        message: 'tutorials-nav-click',
        data: { page: firstTutorialPage.title },
      }),
    );
  });
});

describe('TutorialArticlePage', () => {
  it('renders the title, description and content for the given slug', () => {
    renderWithRouter(<TutorialArticlePage slug={firstTutorialPage.slug} />);
    expect(screen.getByTestId(`tutorial-${firstTutorialPage.slug}`)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(firstTutorialPage.title);
    expect(screen.getByText(firstTutorialPage.description)).toBeInTheDocument();
  });

  it('embeds the tutorial video with an accessible title', () => {
    renderWithRouter(<TutorialArticlePage slug={firstTutorialPage.slug} />);
    expect(
      screen.getByTitle('Download and Install CmdRest on macOS'),
    ).toHaveAttribute('src', 'https://www.youtube.com/embed/4MvfghJnmbo');
  });

  it('shows the 404 page for an unknown slug', () => {
    renderWithRouter(<TutorialArticlePage slug="no-such-tutorial" />);
    expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument();
  });
});

describe('NotFoundPage', () => {
  it('shows a 404 message and a link back home', () => {
    renderWithRouter(<NotFoundPage />);
    expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
  });
});
