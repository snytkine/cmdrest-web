/**
 * Google Analytics 4 (gtag.js) integration.
 *
 * Enabled only in production builds that were given a measurement ID
 * through the `VITE_GA_MEASUREMENT_ID` build-time variable (set as a
 * GitHub repository variable for the deploy workflow; see the README).
 * Local development, tests and builds without the variable never load
 * Google's script or send anything.
 *
 * What is sent:
 * - a `page_view` for the first page and for every client-side
 *   navigation. GA's automatic page view is turned off
 *   (`send_page_view: false`) because the site sends its own: the router
 *   changes the URL before the page transition swaps the content, so GA's
 *   history-change detection would record the previous page's title.
 * - the key interactions the site already logs (downloads, outbound
 *   links, call-to-action buttons, docs exports) as GA events; see
 *   {@link GA_EVENTS}.
 *
 * Both come from the logging framework's interaction listeners
 * (`onInteraction`), so components never call analytics directly.
 */
import { getLogger, onInteraction, PAGE_VIEW_ACTION } from '../logging';

/** Event parameters as GA accepts them. */
type GaParams = Record<string, string | number | boolean>;

/** The global `gtag()` function and its queue. */
type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

/** Shape of a GA4 measurement ID, e.g. `G-AB12CD34EF`. */
const MEASUREMENT_ID = /^G-[A-Z0-9]+$/;

/** Reads a string field of an interaction payload ('' when missing). */
function field(data: Record<string, unknown> | undefined, key: string): string {
  const value = data?.[key];
  return typeof value === 'string' ? value : '';
}

/**
 * Site interactions forwarded to GA, keyed by the action name passed to
 * `logInteraction`: the GA event name and its parameters. Interactions
 * not listed here (theme switch, menu toggles, animation toggles, ...)
 * stay out of analytics.
 */
export const GA_EVENTS: Readonly<
  Record<string, { readonly event: string; readonly params: (data?: Record<string, unknown>) => GaParams }>
> = {
  // Download page OS buttons: { os: 'macos' | 'windows' | 'linux' }.
  'download-click': { event: 'download_click', params: (data) => ({ os: field(data, 'os') }) },
  // GitHub links in the navbar, footer and banner: { target: 'github-navbar', ... }.
  'outbound-click': { event: 'outbound_click', params: (data) => ({ link_id: field(data, 'target') }) },
  // Hero and banner buttons: { target: 'download', 'docs', ... }.
  'cta-click': { event: 'cta_click', params: (data) => ({ link_id: field(data, 'target') }) },
  // Docs toolbar: { format: 'pdf' | 'markdown', slug }.
  'doc-export-click': {
    event: 'doc_export',
    params: (data) => ({ format: field(data, 'format'), doc_slug: field(data, 'slug') }),
  },
};

/**
 * Sends one interaction to GA: page views as `page_view` (with the
 * current URL and title), listed interactions as their GA event.
 */
function forward(gtag: Gtag, action: string, data?: Record<string, unknown>): void {
  if (action === PAGE_VIEW_ACTION) {
    gtag('event', 'page_view', {
      page_location: window.location.href,
      page_title: document.title,
    });
    return;
  }
  const mapping = GA_EVENTS[action];
  if (mapping !== undefined) {
    gtag('event', mapping.event, mapping.params(data));
  }
}

/**
 * Loads gtag.js for `measurementId` and starts forwarding page views and
 * key interactions. Returns a function that stops forwarding. An invalid
 * ID is reported and ignored.
 */
export function initGoogleAnalytics(measurementId: string): () => void {
  const id = measurementId.trim();
  if (!MEASUREMENT_ID.test(id)) {
    getLogger('analytics').warn('Ignoring invalid Google Analytics measurement ID', { id });
    return () => undefined;
  }

  // The standard gtag.js bootstrap: calls are queued in dataLayer until
  // the script has loaded. gtag.js only processes `arguments` objects,
  // not arrays, hence the function expression.
  window.dataLayer = window.dataLayer ?? [];
  const dataLayer = window.dataLayer;
  const gtag: Gtag = function gtag() {
    // oxlint-disable-next-line prefer-rest-params
    dataLayer.push(arguments);
  };
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', id, { send_page_view: false });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  document.head.appendChild(script);

  return onInteraction((action, data) => {
    forward(gtag, action, data);
  });
}

/** The build-time settings {@link startAnalytics} reads. */
export interface AnalyticsEnv {
  /** True in production builds (`import.meta.env.PROD`). */
  readonly PROD: boolean;
  /** GA4 measurement ID; analytics stays off without it. */
  readonly VITE_GA_MEASUREMENT_ID?: string;
}

/**
 * Starts Google Analytics when the build allows it: a production build
 * with a measurement ID. Returns whether it was started.
 */
export function startAnalytics(env: AnalyticsEnv): boolean {
  const id = env.VITE_GA_MEASUREMENT_ID?.trim() ?? '';
  if (!env.PROD || id === '') {
    return false;
  }
  initGoogleAnalytics(id);
  return true;
}
