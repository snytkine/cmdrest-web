/**
 * Light/dark theme state.
 *
 * The active theme lives in the `data-theme` attribute of `<html>`; the
 * stylesheet swaps its color tokens based on it. An inline script in
 * `index.html` sets the attribute before first paint (from the saved
 * choice, falling back to the system preference) so there is no flash
 * of the wrong theme; this hook reads the value from there, changes it
 * there and remembers the visitor's choice.
 */
import { useCallback, useEffect, useSyncExternalStore } from 'react';

/** The two color themes the site supports. */
export type Theme = 'light' | 'dark';

/** localStorage key holding the visitor's explicit choice (also read by index.html). */
export const THEME_STORAGE_KEY = 'cmdrest-theme';

/** Components that show the theme, called when it changes. */
const listeners = new Set<() => void>();

/** Registers a component; returns the function that removes it. */
function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The theme `<html>` has now. */
function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

/** Sets the theme on `<html>`, so the CSS tokens follow it. */
function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  for (const listener of listeners) {
    listener();
  }
}

/** Returns the active theme and a function that flips it. */
export function useTheme(): { theme: Theme; toggleTheme: () => void } {
  // The static HTML is made for the light theme; React switches to the
  // visitor's right after it took the page over. The colors are right
  // from the start, because the CSS only looks at <html>.
  const theme = useSyncExternalStore(subscribe, currentTheme, () => 'light' as const);

  // Without the script of index.html the attribute may be missing.
  useEffect(() => {
    if (document.documentElement.dataset.theme === undefined) {
      applyTheme(currentTheme());
    }
  }, []);

  const toggleTheme = useCallback((): void => {
    const next: Theme = currentTheme() === 'light' ? 'dark' : 'light';
    applyTheme(next);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode); the toggle still
      // works for this visit.
    }
  }, []);

  return { theme, toggleTheme };
}
