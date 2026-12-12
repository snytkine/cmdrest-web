/**
 * Tests for the tutorials section when tutorials are configured.
 *
 * The real `tutorialPages` list is currently empty, so this file mocks
 * `src/tutorials/config` with two sample pages to keep the sidebar and
 * article rendering covered for when real tutorials are added.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { TutorialsPage } from './TutorialsPage';
import { TutorialArticlePage } from './TutorialArticlePage';
import { renderWithRouter, captureLogs } from '../test/helpers';
import type { CaptureTransport } from '../test/helpers';

vi.mock('../tutorials/config', () => {
  const first = {
    slug: 'first-steps',
    title: 'First Steps',
    description: 'Run your first suite.',
    Content: () => <p>First steps body</p>,
  };
  const second = {
    slug: 'assertions',
    title: 'Assertions',
    description: 'Check responses.',
    Content: () => <p>Assertions body</p>,
  };
  const pages = [first, second];
  return {
    tutorialPages: pages,
    firstTutorialPage: first,
    getTutorialPage: (slug: string) => pages.find((page) => page.slug === slug),
  };
});

let capture: CaptureTransport;
let restore: () => void;

beforeEach(() => {
  ({ capture, restore } = captureLogs());
});

afterEach(() => {
  restore();
});

describe('TutorialsPage with tutorials', () => {
  it('renders a sidebar link for every configured tutorial', () => {
    renderWithRouter(<TutorialsPage />);
    expect(screen.getByRole('complementary', { name: 'Tutorial pages' })).toBeInTheDocument();
    // The first tutorial is served at the section root.
    expect(screen.getByRole('link', { name: 'First Steps' })).toHaveAttribute('href', '/tutorials');
    expect(screen.getByRole('link', { name: 'Assertions' })).toHaveAttribute(
      'href',
      '/tutorials/assertions',
    );
  });

  it('logs a tutorials-nav-click interaction naming the page', () => {
    renderWithRouter(<TutorialsPage />);
    fireEvent.click(screen.getByRole('link', { name: 'Assertions' }));
    expect(capture.records).toContainEqual(
      expect.objectContaining({ message: 'tutorials-nav-click', data: { page: 'Assertions' } }),
    );
  });
});

describe('TutorialArticlePage with tutorials', () => {
  it('renders the title, description and content for the given slug', () => {
    renderWithRouter(<TutorialArticlePage slug="assertions" />);
    expect(screen.getByTestId('tutorial-assertions')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Assertions');
    expect(screen.getByText('Check responses.')).toBeInTheDocument();
    expect(screen.getByText('Assertions body')).toBeInTheDocument();
  });
});
