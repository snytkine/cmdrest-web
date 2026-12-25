/**
 * Tests for the four content pages. The canvas scenes are mocked out:
 * jsdom has no canvas 2D context, and their own logic is covered by
 * `matrixRain.test.ts` / `MatrixScene.test.tsx` and
 * `wordRain.test.ts` / `WordRainScene.test.tsx`.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import * as docsRender from '../docs/render';
import { HomePage } from './HomePage';
import { FeaturesPage } from './FeaturesPage';
import { DownloadPage } from './DownloadPage';
import { ReleaseNotesPage } from './ReleaseNotesPage';
import { DocsPage } from './DocsPage';
import { DocArticlePage } from './DocArticlePage';
import { DocExamplesPage } from './DocExamplesPage';
import { TutorialsComingSoon, TutorialsPage } from './TutorialsPage';
import { TutorialArticlePage } from './TutorialArticlePage';
import { NotFoundPage } from './NotFoundPage';
import { features, getHighlightedFeatures, groupFeaturesByCategory } from '../content/features';
import { downloadTargets } from '../content/downloads';
import { site } from '../content/site';
import { docNavItems, firstDocPage } from '../docs/config';
import { tutorialPages, firstTutorialPage } from '../tutorials/config';
import { renderWithRouter, captureLogs } from '../test/helpers';
import { sampleData } from '../test/releases';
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

  it('shows the DemandDNS promo as a labelled region under the CTA banner', () => {
    renderWithRouter(<HomePage />);
    const promo = screen.getByRole('region', { name: 'Need a DNS server for your network?' });
    expect(within(promo).getByRole('heading', { level: 2 })).toHaveTextContent(
      'Need a DNS server for your network?',
    );
    expect(promo).toHaveTextContent(/full-featured DNS server for macOS and Windows/);
    // It comes after the "Ready to ship" banner in reading order.
    const cta = screen.getByRole('heading', { name: /Ready to ship/ });
    expect(cta.compareDocumentPosition(promo) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('links the promo to demanddns.com in the same tab and logs the click', () => {
    const { capture, restore } = captureLogs();
    renderWithRouter(<HomePage />);
    const link = screen.getByRole('link', { name: 'DemandDNS' });
    expect(link).toHaveAttribute('href', 'https://demanddns.com');
    expect(link).not.toHaveAttribute('target');
    fireEvent.click(link);
    expect(capture.records).toContainEqual(
      expect.objectContaining({ message: 'outbound-click', data: { target: 'demanddns-promo' } }),
    );
    restore();
  });

  it('links the primary calls to action to the download page and docs', () => {
    renderWithRouter(<HomePage />);
    for (const name of [`Download ${site.name}`, 'Download now']) {
      expect(screen.getByRole('link', { name })).toHaveAttribute('href', '/download');
    }
    expect(screen.getByRole('link', { name: 'Read the docs' })).toHaveAttribute('href', '/docs');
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

  it('lists the features of each category as a list', () => {
    renderWithRouter(<FeaturesPage />);
    const lists = screen.getAllByRole('list');
    expect(lists).toHaveLength(groupFeaturesByCategory().size);
    const items = lists.flatMap((list) => [...list.children]);
    expect(items).toHaveLength(features.length);
    items.forEach((item) => expect(item.tagName).toBe('LI'));
  });

  it('renders one section heading per category with a count badge', () => {
    renderWithRouter(<FeaturesPage />);
    for (const [category, categoryFeatures] of groupFeaturesByCategory()) {
      const count = categoryFeatures.length;
      // The visual badge is hidden; the heading's name spells the count out.
      const name = `${category}: ${count} ${count === 1 ? 'feature' : 'features'}`;
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument();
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

  it('titles the macOS notice with a real heading', () => {
    renderWithRouter(<DownloadPage />);
    const notice = screen.getByTestId('macos-notice');
    expect(within(notice).getByRole('heading', { level: 2 })).toHaveTextContent('Important — macOS users');
  });

  it('links every download button to the releases page when it knows no files', () => {
    renderWithRouter(<DownloadPage />);
    for (const target of downloadTargets) {
      expect(screen.getByRole('link', { name: `Get for ${target.name}` })).toHaveAttribute(
        'href',
        site.links.releases,
      );
    }
  });

  // Popup-blocker extensions cancel clicks on target="_blank" links, which
  // left the download buttons doing nothing; they must open in the same tab.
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

describe('DownloadPage with release data', () => {
  const { downloads } = sampleData;

  it('links every button straight to the file, with its version, size and checksum', () => {
    renderWithRouter(<DownloadPage downloads={downloads} />);
    for (const { id, name } of downloadTargets) {
      const file = downloads[id];
      const link = screen.getByRole('link', { name: `Get for ${name}` });
      expect(link).toHaveAttribute('href', file?.url);
      expect(link).not.toHaveAttribute('target');
      expect(link).toHaveAccessibleDescription(`Version ${file?.version} · 26.8 MB`);
      expect(screen.getByTestId(`download-${id}`)).toHaveTextContent(`SHA-256 checksum for ${name}${file?.sha256}`);
    }
  });

  it('names the real files in the instructions', () => {
    renderWithRouter(<DownloadPage downloads={downloads} />);
    expect(screen.getByTestId('macos-notice')).toHaveTextContent(
      'sudo installer -pkg ~/Downloads/cmd-rest-9.10.0-macos-aarch64.pkg -target /',
    );
    expect(screen.getByTestId('macos-notice')).not.toHaveTextContent('<version>');
    expect(screen.getByTestId('linux-notice')).toHaveTextContent('chmod +x ~/Downloads/cmd-rest-linux-amd64');
  });

  it('falls back to the releases page only for a system without a file, and copes without a checksum', () => {
    const { windows, macos } = downloads;
    if (windows === undefined || macos === undefined) throw new Error('incomplete sample');
    const { sha256: _, ...withoutChecksum } = windows;
    renderWithRouter(<DownloadPage downloads={{ macos, windows: withoutChecksum }} />);
    expect(screen.getByRole('link', { name: 'Get for Linux' })).toHaveAttribute('href', site.links.releases);
    expect(screen.getByRole('link', { name: 'Get for Windows' })).toHaveAttribute('href', windows.url);
    expect(screen.getByTestId('download-windows')).not.toHaveTextContent('SHA-256');
  });

  it('logs the version that is downloaded', () => {
    renderWithRouter(<DownloadPage downloads={downloads} />);
    fireEvent.click(screen.getByRole('link', { name: 'Get for macOS' }));
    expect(capture.records).toContainEqual(
      expect.objectContaining({ message: 'download-click', data: { os: 'macos', version: '9.10.0' } }),
    );
  });
});

describe('ReleaseNotesPage', () => {
  it('shows every version with its date, notes and a link of its own', () => {
    renderWithRouter(<ReleaseNotesPage notes={sampleData.notes} />);
    const releases = screen.getAllByRole('article');
    expect(releases).toHaveLength(sampleData.notes.length);
    const newest = screen.getByRole('article', { name: 'Version 9.10.0' });
    expect(newest).toHaveTextContent('February 3, 2030');
    expect(within(newest).getByRole('heading', { level: 2 })).toHaveAttribute('id', 'v9.10.0');
    expect(within(newest).getByRole('heading', { level: 3, name: 'Features' })).toBeInTheDocument();
    expect(within(newest).getByRole('link', { name: '9.10.0 on GitHub' })).toHaveAttribute(
      'href',
      `${site.links.releases}/tag/v9.10.0`,
    );
  });

  it('refers to GitHub when the site was built without releases', () => {
    renderWithRouter(<ReleaseNotesPage />);
    expect(screen.queryByRole('article')).toBeNull();
    expect(screen.getByText(/The release notes are on the/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'GitHub releases page' })).toHaveAttribute('href', site.links.releases);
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
    const nav = screen.getByRole('navigation', { name: 'Documentation pages' });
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

  it('shows an alert, not an endless "Loading…", when the document fails to load', async () => {
    const { restore } = captureLogs();
    const spy = vi.spyOn(docsRender, 'renderDoc').mockRejectedValueOnce(new Error('chunk failed'));
    renderWithRouter(<DocArticlePage slug="assertions" />, '/docs/assertions');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(/“Assertions” could not be loaded/);
    expect(within(alert).getByRole('link', { name: 'reload the page' })).toHaveAttribute(
      'href',
      '/docs/assertions',
    );
    expect(screen.queryByText('Loading…')).toBeNull();
    spy.mockRestore();
    restore();
  });

  it('shows the 404 page for an unknown slug', () => {
    renderWithRouter(<DocArticlePage slug="no-such-doc" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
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

// Behaviour with configured tutorials is covered in
// TutorialsWithPages.test.tsx, which mocks the tutorial config.
describe('TutorialsPage', () => {
  it('has no tutorials configured yet', () => {
    expect(tutorialPages).toHaveLength(0);
    expect(firstTutorialPage).toBeUndefined();
  });

  it('omits the sidebar navigation while there are no tutorials', () => {
    renderWithRouter(<TutorialsPage />);
    expect(screen.getByText('Tutorials', { selector: '.page-hero__title' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Tutorial pages' })).toBeNull();
  });
});

describe('TutorialsComingSoon', () => {
  it('announces that tutorials are coming soon and links to the docs', () => {
    renderWithRouter(<TutorialsComingSoon />);
    expect(screen.getByRole('heading', { name: 'Tutorials coming soon' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'the documentation' })).toHaveAttribute(
      'href',
      '/docs',
    );
  });
});

describe('TutorialArticlePage', () => {
  it('shows the 404 page for an unknown slug', () => {
    renderWithRouter(<TutorialArticlePage slug="no-such-tutorial" />);
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });
});

describe('NotFoundPage', () => {
  it('shows a 404 message and a link back home', () => {
    renderWithRouter(<NotFoundPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/');
  });
});
