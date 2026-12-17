/**
 * Sticky top navigation bar.
 *
 * Desktop: brand on the left; page links (each with a small glass icon
 * that tilts on hover), a GitHub link and the light/dark theme switch on
 * the right. Small screens (<=980px): the links collapse behind a
 * hamburger button into a dropdown panel; the theme switch stays in the
 * bar. Menu toggles, theme changes and outbound clicks are logged
 * through the site's logging framework.
 *
 * Mobile menu keyboard behavior: the dropdown comes before the hamburger
 * button in the DOM (it sits left of the bar's actions on desktop), so
 * opening it moves focus to its first link: otherwise Tab would skip
 * from the button straight past the open menu into the page. Escape
 * closes the menu and returns focus to the button; focus leaving the
 * navbar, or a click outside it, closes the menu too.
 */
import { useEffect, useRef, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { navItems, site } from '../content/site';
import { logInteraction } from '../logging';
import { useTheme } from '../hooks/useTheme';
import { GlassIcon } from './GlassIcon';
import { ThemeToggle } from './ThemeToggle';

/** Small terminal-window logo mark rendered next to the brand name. */
function LogoMark(): React.JSX.Element {
  return (
    <svg className="navbar__logo" viewBox="0 0 64 64" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="12" fill="#0f172a" />
      <path
        d="M18 24 L30 33 L18 42"
        fill="none"
        stroke="#4ade80"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="34" y="40" width="14" height="5" rx="2.5" fill="#4ade80" />
    </svg>
  );
}

/** The site-wide navigation bar. */
export function NavBar(): React.JSX.Element {
  // Whether the mobile dropdown menu is currently open.
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const headerRef = useRef<HTMLElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);

  // While the mobile menu is open: Escape closes it (focus returns to the
  // hamburger button if it was inside the menu, so it is not lost when
  // the menu hides), and a click outside the navbar closes it.
  useEffect(() => {
    if (!menuOpen) {
      return undefined;
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        if (navRef.current?.contains(document.activeElement) === true) {
          toggleRef.current?.focus();
        }
        setMenuOpen(false);
      }
    };
    const onPointerDown = (event: PointerEvent): void => {
      if (!(event.target instanceof Node) || headerRef.current?.contains(event.target) !== true) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  // Opening the menu moves focus to its first link (see the file comment).
  useEffect(() => {
    if (menuOpen) {
      navRef.current?.querySelector<HTMLElement>('a')?.focus();
    }
  }, [menuOpen]);

  /** Closes the menu once keyboard focus moves outside the navbar. */
  const handleBlur = (event: React.FocusEvent<HTMLElement>): void => {
    const next = event.relatedTarget;
    // relatedTarget is null when focus leaves the window or lands on
    // nothing focusable; outside clicks are handled by onPointerDown.
    if (menuOpen && next instanceof Node && headerRef.current?.contains(next) !== true) {
      setMenuOpen(false);
    }
  };

  /** Toggles the mobile menu and logs the interaction. */
  const handleToggle = (): void => {
    setMenuOpen((open) => {
      logInteraction('nav-menu-toggle', { open: !open });
      return !open;
    });
  };

  /** Closes the mobile menu after a navigation link is clicked. */
  const handleNavigate = (label: string): void => {
    logInteraction('nav-link-click', { label });
    setMenuOpen(false);
  };

  /** Flips the color theme and logs the theme being switched to. */
  const handleThemeToggle = (): void => {
    logInteraction('theme-toggle', { theme: theme === 'dark' ? 'light' : 'dark' });
    toggleTheme();
  };

  return (
    <header className="navbar" ref={headerRef} onBlur={handleBlur}>
      <div className="container navbar__inner">
        <Link to="/" className="navbar__brand" onClick={() => handleNavigate('brand')}>
          <LogoMark />
          {site.name}
        </Link>

        <nav
          id="primary-navigation"
          ref={navRef}
          className={`navbar__links${menuOpen ? ' navbar__links--open' : ''}`}
          aria-label="Primary"
        >
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              // NavLink exposes `isActive` so the current page gets the
              // highlighted pill style.
              className={({ isActive }) =>
                `navbar__link${isActive ? ' navbar__link--active' : ''}`
              }
              onClick={() => handleNavigate(item.label)}
            >
              <GlassIcon name={item.icon} />
              {item.label}
            </NavLink>
          ))}
          <a
            className="button button--secondary navbar__github"
            href={site.links.sourceCode}
            target="_blank"
            rel="noreferrer"
            onClick={() => logInteraction('outbound-click', { target: 'github-navbar' })}
          >
            GitHub
          </a>
        </nav>

        <div className="navbar__actions">
          <ThemeToggle theme={theme} onToggle={handleThemeToggle} />

          {/* Hamburger toggle — only visible on small screens (CSS). */}
          <button
            type="button"
            ref={toggleRef}
            className="navbar__toggle"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={handleToggle}
          >
            {/* Simple hamburger / close glyph depending on state. */}
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              {menuOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
