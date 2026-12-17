/**
 * Tests for the Google Analytics integration: when it starts, how gtag.js
 * is bootstrapped, and which page views and interactions reach GA.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { GA_EVENTS, initGoogleAnalytics, startAnalytics } from './googleAnalytics';
import { captureLogs } from '../test/helpers';
import { logInteraction, logPageView, setGlobalLevel } from '../logging';

/** The gtag.js <script> elements currently in the document. */
function gtagScripts(): HTMLScriptElement[] {
  return [...document.querySelectorAll<HTMLScriptElement>('script[src*="googletagmanager.com/gtag/js"]')];
}

/** dataLayer entries as plain arrays (gtag pushes `arguments` objects). */
function dataLayerCalls(): unknown[][] {
  return (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));
}

/** The `gtag('event', ...)` calls recorded so far. */
function events(): unknown[][] {
  return dataLayerCalls().filter((call) => call[0] === 'event');
}

let stop: (() => void) | undefined;

afterEach(() => {
  stop?.();
  stop = undefined;
  gtagScripts().forEach((script) => script.remove());
  delete window.dataLayer;
  delete window.gtag;
});

describe('startAnalytics', () => {
  it('stays off outside production builds', () => {
    expect(startAnalytics({ PROD: false, VITE_GA_MEASUREMENT_ID: 'G-TEST123' })).toBe(false);
    expect(gtagScripts()).toHaveLength(0);
    expect(window.gtag).toBeUndefined();
  });

  it('stays off in production builds without a measurement ID', () => {
    expect(startAnalytics({ PROD: true })).toBe(false);
    expect(startAnalytics({ PROD: true, VITE_GA_MEASUREMENT_ID: '  ' })).toBe(false);
    expect(gtagScripts()).toHaveLength(0);
  });

  it('starts in production builds with a measurement ID', () => {
    expect(startAnalytics({ PROD: true, VITE_GA_MEASUREMENT_ID: ' G-TEST123 ' })).toBe(true);
    expect(gtagScripts()).toHaveLength(1);
  });
});

describe('initGoogleAnalytics', () => {
  it('loads gtag.js asynchronously for the measurement ID', () => {
    stop = initGoogleAnalytics('G-TEST123');
    const [script] = gtagScripts();
    expect(script?.src).toBe('https://www.googletagmanager.com/gtag/js?id=G-TEST123');
    expect(script?.async).toBe(true);
  });

  it('configures GA without its automatic page view', () => {
    stop = initGoogleAnalytics('G-TEST123');
    const calls = dataLayerCalls();
    expect(calls[0]?.[0]).toBe('js');
    expect(calls[1]).toEqual(['config', 'G-TEST123', { send_page_view: false }]);
    // gtag.js ignores arrays: entries must be `arguments` objects.
    expect(Object.prototype.toString.call(window.dataLayer?.[0])).toBe('[object Arguments]');
  });

  it('ignores an invalid measurement ID', () => {
    const { capture, restore } = captureLogs();
    stop = initGoogleAnalytics('UA-12345-1');
    expect(gtagScripts()).toHaveLength(0);
    expect(window.gtag).toBeUndefined();
    expect(capture.records).toContainEqual(
      expect.objectContaining({ level: 'warn', message: 'Ignoring invalid Google Analytics measurement ID' }),
    );
    restore();
  });

  it('sends a page view with the current URL and title', () => {
    stop = initGoogleAnalytics('G-TEST123');
    document.title = 'Assertions · Docs · CmdRest';
    logPageView('/docs/assertions');
    expect(events()).toEqual([
      ['event', 'page_view', { page_location: window.location.href, page_title: 'Assertions · Docs · CmdRest' }],
    ]);
  });

  it('sends the key interactions as GA events', () => {
    stop = initGoogleAnalytics('G-TEST123');
    logInteraction('download-click', { os: 'macos' });
    logInteraction('outbound-click', { target: 'footer-source' });
    logInteraction('cta-click', { target: 'download' });
    logInteraction('doc-export-click', { format: 'pdf', slug: 'assertions' });
    expect(events()).toEqual([
      ['event', 'download_click', { os: 'macos' }],
      ['event', 'outbound_click', { link_id: 'footer-source' }],
      ['event', 'cta_click', { link_id: 'download' }],
      ['event', 'doc_export', { format: 'pdf', doc_slug: 'assertions' }],
    ]);
    expect(Object.keys(GA_EVENTS)).toHaveLength(4);
  });

  it('keeps other interactions out of analytics', () => {
    stop = initGoogleAnalytics('G-TEST123');
    logInteraction('theme-toggle', { theme: 'dark' });
    logInteraction('nav-menu-toggle', { open: true });
    expect(events()).toEqual([]);
  });

  it('still sends events when production trims logging to warnings', () => {
    stop = initGoogleAnalytics('G-TEST123');
    setGlobalLevel('warn');
    try {
      logPageView('/features');
      expect(events()).toHaveLength(1);
    } finally {
      setGlobalLevel('debug');
    }
  });

  it('stops forwarding once stopped', () => {
    stop = initGoogleAnalytics('G-TEST123');
    stop();
    logPageView('/features');
    expect(events()).toEqual([]);
  });
});
