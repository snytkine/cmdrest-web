/**
 * Accessibility coverage for the whole site.
 *
 * - Automated WCAG checks (axe-core) on every route, with the real
 *   hero animation and its start/stop button rendered. jsdom has no
 *   layout engine, so axe's colour-contrast rule cannot run there;
 *   contrast is instead verified against the design tokens below.
 * - Structure: skip link, landmarks, a top-level heading per page, page titles.
 * - Keyboard: tab order and the mobile menu.
 * - Colour: every text/background token pair meets WCAG AA (4.5:1) in
 *   both themes, computed from the real `global.css`.
 * - Scaling: font sizes are relative (rem), so text follows the
 *   browser's font-size setting and zoom.
 */
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { navItems } from './content/site';
import { NOT_FOUND_TITLE, titleForPath } from './content/pageTitle';
import { docNavItems } from './docs/config';
import { DownloadPage } from './pages/DownloadPage';
import { ReleaseNotesPage } from './pages/ReleaseNotesPage';
import { renderWithRouter } from './test/helpers';
import { sampleData } from './test/releases';
// Raw file contents, bundled by Vite (no Node APIs needed).
import css from './styles/global.css?raw';
import indexHtml from '../index.html?raw';

/** Minimal stand-in for CanvasRenderingContext2D (jsdom has none). */
function createFakeContext(): CanvasRenderingContext2D {
  return {
    fillStyle: '',
    globalAlpha: 1,
    font: '',
    textAlign: 'center',
    textBaseline: 'middle',
    setTransform: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
    drawImage: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    createFakeContext() as unknown as ReturnType<HTMLCanvasElement['getContext']>,
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** Runs axe on the document body and returns readable violation summaries. */
async function axeViolations(): Promise<string[]> {
  const results = await axe.run(document.body, {
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
    rules: {
      // Needs real layout/colour computation, which jsdom lacks (see the token tests below).
      'color-contrast': { enabled: false },
      // The page is rendered as a fragment inside the test container.
      region: { enabled: false },
    },
  });
  return results.violations.map(
    (violation) =>
      `${violation.id}: ${violation.help} -> ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`,
  );
}

const ROUTES = [
  ['home', '/'],
  ['features', '/features'],
  ['download', '/download'],
  ['release notes', '/release-notes'],
  ['docs index', '/docs'],
  ['docs examples', '/docs/examples'],
  ['tutorials', '/tutorials'],
  ['not found', '/no-such-page'],
] as const;

describe('automated WCAG checks (axe-core)', () => {
  it.each(ROUTES)('the %s page has no violations', async (_name, path) => {
    renderWithRouter(<App />, path);
    // Docs articles load their markdown asynchronously.
    await waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument());
    expect(await axeViolations()).toEqual([]);
  });

  it('the home page has no violations after the animation is stopped', async () => {
    renderWithRouter(<App />);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Stop animation' }));
    expect(await axeViolations()).toEqual([]);
  });
});

describe('page structure', () => {
  it.each(ROUTES)('the %s page has exactly one top-level heading, a main landmark and a labelled primary nav', async (_name, path) => {
    renderWithRouter(<App />, path);
    // findAll: docs articles (which carry the <h1>) render asynchronously.
    expect(await screen.findAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Primary' })).toBeInTheDocument();
  });

  it('never uses a positive tabindex', () => {
    renderWithRouter(<App />);
    const positive = [...document.querySelectorAll('[tabindex]')].filter(
      (element) => Number(element.getAttribute('tabindex')) > 0,
    );
    expect(positive).toEqual([]);
  });

  it('gives every button and link an accessible name', () => {
    renderWithRouter(<App />);
    for (const element of [...screen.getAllByRole('button'), ...screen.getAllByRole('link')]) {
      expect(element).toHaveAccessibleName();
    }
  });

  it('hides the decorative background from assistive technology', () => {
    renderWithRouter(<App />);
    expect(screen.getByTestId('tech-background')).toHaveAttribute('aria-hidden', 'true');
  });

  it('declares the page language in index.html and does not block zooming', () => {
    const html = indexHtml;
    expect(html).toMatch(/<html[^>]*\slang="en"/);
    const viewport = /<meta name="viewport" content="([^"]*)"/.exec(html)?.[1] ?? '';
    expect(viewport).not.toMatch(/user-scalable\s*=\s*(no|0)/);
    expect(viewport).not.toMatch(/maximum-scale/);
  });
});

describe('skip link', () => {
  it('is the first focusable element and targets the main landmark', async () => {
    renderWithRouter(<App />);
    await userEvent.setup().tab();
    const skipLink = screen.getByRole('link', { name: 'Skip to main content' });
    expect(skipLink).toHaveFocus();
    expect(skipLink).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main-content');
  });

  it('moves keyboard focus into the main landmark when activated', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('main')).toHaveFocus();
  });

  it('makes main focusable only while it holds focus', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    const main = screen.getByRole('main');
    // Not focusable as rendered: scanners see a plain landmark, and mouse
    // clicks on its text do not pull focus onto it.
    expect(main).not.toHaveAttribute('tabindex');
    await user.tab();
    await user.keyboard('{Enter}');
    expect(main).toHaveFocus();
    expect(main).toHaveAttribute('tabindex', '-1');
    // Tabbing on continues inside main and drops the temporary tabindex.
    await user.tab();
    expect(main).not.toHaveFocus();
    expect(main).toContainElement(document.activeElement as HTMLElement);
    await waitFor(() => expect(main).not.toHaveAttribute('tabindex'));
  });
});

describe('page titles', () => {
  it('gives each section its own descriptive title', () => {
    expect(titleForPath('/')).toMatch(/CmdRest/);
    const titles = navItems.map((item) => titleForPath(item.path));
    expect(new Set(titles).size).toBe(titles.length);
    expect(titleForPath('/features')).toBe('Features · CmdRest');
  });

  it('titles each docs page after the page itself', () => {
    expect(titleForPath('/docs')).toBe('Introduction · Docs · CmdRest');
    expect(titleForPath('/docs/assertions')).toBe('Assertions · Docs · CmdRest');
    expect(titleForPath('/docs/examples')).toBe('Examples · Docs · CmdRest');
    const docTitles = docNavItems.map((item) => titleForPath(item.path));
    expect(new Set(docTitles).size).toBe(docTitles.length);
  });

  it('titles the tutorials index while there are no tutorials', () => {
    expect(titleForPath('/tutorials')).toBe('Tutorials · CmdRest');
  });

  it('titles every path that shows the 404 page as "Page not found"', () => {
    for (const path of ['/no-such-page', '/docs/no-such-doc', '/tutorials/download-and-install', '/features/extra', '/docs/assertions/extra']) {
      expect(titleForPath(path)).toBe(NOT_FOUND_TITLE);
    }
    expect(titleForPath('/features/')).toBe('Features · CmdRest');
  });

  it('updates document.title on navigation', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    expect(document.title).toBe(titleForPath('/'));
    await user.click(screen.getByRole('link', { name: 'Features' }));
    fireEvent.animationEnd(screen.getByTestId('page-transition'));
    expect(document.title).toBe(titleForPath('/features'));
  });
});

describe('keyboard navigation', () => {
  it('tabs through the navbar in reading order', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    await user.tab(); // skip link
    await user.tab(); // brand
    expect(screen.getByRole('link', { name: 'CmdRest' })).toHaveFocus();
    for (const item of navItems) {
      await user.tab();
      expect(screen.getByRole('link', { name: item.label })).toHaveFocus();
    }
  });

  it('exposes the theme switch as a labelled, keyboard-operable switch', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    const toggle = screen.getByRole('switch', { name: 'Dark mode' });
    const before = toggle.getAttribute('aria-checked');
    toggle.focus();
    await user.keyboard(' ');
    expect(toggle.getAttribute('aria-checked')).not.toBe(before);
  });

  it('keeps the mobile menu state exposed and closes it with Escape', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    const menu = screen.getByRole('button', { name: 'Open menu' });
    expect(menu).toHaveAttribute('aria-expanded', 'false');
    expect(menu).toHaveAttribute('aria-controls', 'primary-navigation');
    await user.click(menu);
    expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('animation controls', () => {
  it('the hero animation has a keyboard-operable stop/start button', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    const stop = screen.getByRole('button', { name: 'Stop animation' });
    stop.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Start animation' })).toHaveFocus();
  });

  it('the smaller Features-page banner has no start/stop button', async () => {
    renderWithRouter(<App />, '/features');
    expect(screen.getByTestId('wordrain-scene')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /animation/i })).not.toBeInTheDocument();
  });

  it('honours prefers-reduced-motion in the stylesheet', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });
});

// ---- Colour contrast and font scaling, computed from global.css -----------------


/** Extracts `--token: value` pairs from the first rule whose selector matches. */
function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('\n}', start));
  const result: Record<string, string> = {};
  for (const match of body.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
    result[match[1] as string] = (match[2] as string).trim();
  }
  return result;
}

/** WCAG relative luminance of a `#rrggbb` colour. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two `#rrggbb` colours. */
function contrast(foreground: string, background: string): number {
  const [lighter, darker] = [luminance(foreground), luminance(background)].sort((a, b) => b - a) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

/** Text token / background token pairs that actually appear together. */
const TEXT_PAIRS: readonly [string, string][] = [
  ['--color-ink', '--color-bg'],
  ['--color-ink', '--color-surface'],
  ['--color-ink-soft', '--color-bg'],
  ['--color-ink-soft', '--color-surface'],
  ['--color-ink-faint', '--color-bg'],
  ['--color-ink-faint', '--color-surface'],
  ['--color-green', '--color-bg'],
  ['--color-green', '--color-surface'],
  ['--color-green-dark', '--color-bg'],
  ['--color-green-dark', '--color-surface'],
];

describe('colour contrast (WCAG AA, computed from global.css)', () => {
  const light = tokens(':root');
  // The dark theme only overrides some tokens; the rest are inherited.
  const dark = { ...light, ...tokens(":root[data-theme='dark']") };

  describe.each([
    ['light', light],
    ['dark', dark],
  ] as const)('%s theme', (_theme, palette) => {
    it.each(TEXT_PAIRS)('%s on %s is at least 4.5:1', (foreground, background) => {
      expect(contrast(palette[foreground] as string, palette[background] as string)).toBeGreaterThanOrEqual(4.5);
    });

    it('white text on the filled primary button is at least 4.5:1, also when hovered', () => {
      expect(contrast('#ffffff', palette['--color-button'] as string)).toBeGreaterThanOrEqual(4.5);
      expect(contrast('#ffffff', palette['--color-button-hover'] as string)).toBeGreaterThanOrEqual(4.5);
    });

    it('the focus ring (--color-green-dark) is at least 3:1 against the page background', () => {
      expect(contrast(palette['--color-green-dark'] as string, palette['--color-bg'] as string)).toBeGreaterThanOrEqual(3);
    });
  });

  it('the animation button text is at least 4.5:1 on its dark background', () => {
    expect(contrast('#f1f5f9', '#060b16')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('font scaling', () => {
  it('underlines the promo link, so it is not identified by colour alone', () => {
    const rule = /\.promo-banner__link a \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(rule).toMatch(/text-decoration:\s*underline/);
  });

  // The site is tested without release data, so the routes above show the pages without it.
  it.each([
    ['download', <DownloadPage key="download" downloads={sampleData.downloads} />],
    ['release notes', <ReleaseNotesPage key="notes" notes={sampleData.notes} />],
  ])('has no violations on the %s page with releases', async (_name, page) => {
    renderWithRouter(<main>{page}</main>);
    expect(await axeViolations()).toEqual([]);
  });

  it('underlines the link inside the footer sentence as well', () => {
    const rule = /\.footer__note a \{([^}]*)\}/.exec(css)?.[1] ?? '';
    expect(rule).toMatch(/text-decoration:\s*underline/);
  });

  it.each(['.markdown a:not(.button)', '.download-note a', '.page-hero__lede a'])('underlines the links inside text: %s', (selector) => {
    const start = css.indexOf(`\n${selector} {`);
    expect(start).toBeGreaterThan(-1);
    expect(css.slice(start, css.indexOf('}', start))).toMatch(/text-decoration:\s*underline/);
  });

  it('lets the docs column shrink to a phone screen', () => {
    const phone = css.slice(css.indexOf('@media', css.indexOf('.docs-error p')));
    expect(phone).toMatch(/\.docs-layout \{[^}]*grid-template-columns: minmax\(0, 1fr\)/);
  });

  it('declares every font size in relative units, so text follows the browser setting', () => {
    const fixed = [...css.matchAll(/font-size:\s*([^;]*\d+(?:\.\d+)?px[^;]*);/g)].map((match) => match[0]);
    expect(fixed).toEqual([]);
  });

  it('does not pin the root font size', () => {
    const htmlRule = /\nhtml\s*{([^}]*)}/.exec(css)?.[1] ?? '';
    expect(htmlRule).not.toMatch(/font-size/);
  });
});

describe('console control', () => {
  it('keeps the button label in sync when stopped via window.cmdrestMatrix', () => {
    renderWithRouter(<App />);
    act(() => window.cmdrestMatrix?.stop());
    expect(screen.getByRole('button', { name: 'Start animation' })).toBeInTheDocument();
  });
});

describe('focus on demand', () => {
  it('keeps main focusable when focus leaves only because the window lost it', async () => {
    const user = userEvent.setup();
    renderWithRouter(<App />);
    const main = screen.getByRole('main');
    await user.tab();
    await user.keyboard('{Enter}');
    expect(main).toHaveAttribute('tabindex', '-1');
    // Switching to another window blurs main but leaves it the active
    // element (it regains focus on return), so it must stay focusable.
    fireEvent.blur(main);
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(main).toHaveFocus();
    expect(main).toHaveAttribute('tabindex', '-1');
  });
});
