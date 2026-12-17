/**
 * Focus management for the skip link and client-side navigation
 * (WCAG 2.4.1 Bypass Blocks, 2.4.3 Focus Order).
 *
 * In a single-page app a route change swaps the content without a page
 * load, so screen readers announce nothing and keyboard focus stays on
 * the link that was activated. Moving focus to the new page's `<h1>`
 * makes screen readers read the page's title and puts keyboard users at
 * the start of the new content. The skip link likewise has to move focus
 * into `<main>` itself: following `#main-content` alone does not.
 *
 * Neither `<main>` nor headings are focusable by default. Rather than
 * giving them a permanent `tabindex="-1"` (which makes every mouse click
 * on plain text inside them grab focus, and which scanners flag on
 * landmarks), focus is moved with {@link focusOnDemand}: the element is
 * made focusable just for that moment and returns to normal on blur.
 */

/** Id of the `<main>` landmark rendered by `Layout`. */
export const MAIN_CONTENT_ID = 'main-content';

/** Marks a `tabindex` that {@link focusOnDemand} added (and will remove). */
const TEMPORARY_TABINDEX = 'data-focus-on-demand';

/**
 * Focuses a normally non-focusable element: adds `tabindex="-1"` (focus
 * by script only, never in the Tab order), focuses it without scrolling,
 * and removes the attribute again once focus leaves. An element that
 * already has its own `tabindex` is focused as it is and left untouched.
 */
export function focusOnDemand(element: HTMLElement): void {
  if (!element.hasAttribute('tabindex')) {
    element.setAttribute('tabindex', '-1');
    element.setAttribute(TEMPORARY_TABINDEX, '');
    const onBlur = (): void => {
      // Checked once the focus change has settled. Switching to another
      // window or tab also blurs the element, but it stays the active
      // element and gets focus back on return: keep it focusable until
      // focus really moves elsewhere in the page.
      setTimeout(() => {
        if (document.activeElement === element) {
          return;
        }
        element.removeEventListener('blur', onBlur);
        element.removeAttribute('tabindex');
        element.removeAttribute(TEMPORARY_TABINDEX);
      }, 0);
    };
    element.addEventListener('blur', onBlur);
  }
  element.focus({ preventScroll: true });
}

/** Moves focus into the `<main>` landmark (the skip link's target). */
export function focusMainContent(): void {
  const main = document.getElementById(MAIN_CONTENT_ID);
  if (main !== null) {
    focusOnDemand(main);
  }
}

/**
 * Moves focus to the first `<h1>` inside `<main>`, or to `<main>`
 * itself while the page has no `<h1>` yet (e.g. a docs article that is
 * still loading). Never scrolls: scrolling is handled by the page
 * transition.
 */
export function focusPageHeading(): void {
  const main = document.getElementById(MAIN_CONTENT_ID);
  if (main === null) {
    return;
  }
  focusOnDemand(main.querySelector<HTMLElement>('h1') ?? main);
}

/**
 * Called when content finishes loading after a navigation: if focus is
 * still parked on `<main>` (where {@link focusPageHeading} put it while
 * the page had no heading), move it on to the now-rendered `<h1>`.
 * Leaves focus alone when the visitor has already moved it elsewhere.
 */
export function focusPageHeadingIfOnMain(): void {
  const main = document.getElementById(MAIN_CONTENT_ID);
  if (main !== null && document.activeElement === main) {
    focusPageHeading();
  }
}
