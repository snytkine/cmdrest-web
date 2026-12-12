/**
 * Configuration of the tutorials section (`/tutorials`).
 *
 * Each entry maps a navigation page (URL slug + sidebar title) to the
 * React component that renders its body content. Unlike the docs section
 * (markdown files), tutorials are mostly non-prose (embedded videos,
 * screenshots, step lists), so their content lives in small components
 * under `src/tutorials/pages/` instead. Adding a new tutorial is a
 * two-step change: add the page component and one entry to {@link tutorialPages}.
 */
import type { ComponentType } from 'react';

/** One tutorial page. */
export interface TutorialPageConfig {
  /** URL segment of the page: `/tutorials/<slug>`. */
  readonly slug: string;
  /** Title shown in the sidebar navigation, the browser and the page heading. */
  readonly title: string;
  /** One-line summary shown under the title on the page. */
  readonly description: string;
  /** Component rendering the tutorial's body content. */
  readonly Content: ComponentType;
}

/**
 * Ordered list of tutorial pages.
 *
 * Empty for now: the original macOS "Download and Install" walkthrough
 * covered the old unsigned binary and was removed when releases moved to
 * the signed `.pkg` installer. While this list is empty, `/tutorials`
 * shows a "coming soon" notice instead of a sidebar and article.
 */
export const tutorialPages: readonly TutorialPageConfig[] = [];

/**
 * The page shown at `/tutorials` itself (also first in the sidebar), or
 * `undefined` when no tutorials are configured yet.
 */
export const firstTutorialPage: TutorialPageConfig | undefined = tutorialPages[0];

/** Looks up a tutorial page by its URL slug. */
export function getTutorialPage(slug: string): TutorialPageConfig | undefined {
  return tutorialPages.find((page) => page.slug === slug);
}
