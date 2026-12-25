# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

## Static pages

Every page is published as an HTML file with its full text, so it opens
with status 200, can be read without JavaScript and is found by search
engines. React then takes the page over in the browser, and moving
between pages works without reloading.

```bash
npm run build:static   # read the releases, build, and write the static pages to dist/
```

- `src/content/pages.ts` lists the pages with their descriptions. Docs
  pages and tutorials are added from `src/docs/config.ts` and
  `src/tutorials/config.ts`; any other new route must be added there.
- `build/prerender.ts` (`npm run prerender`) writes the pages and `404.html`.
- `build/sitemap.ts` (`npm run sitemap`) writes `robots.txt` and
  `sitemap.xml`, which dates each page by the last commit of its files, or
  by the newest release when the page shows releases.
- The first render in the browser must equal the static HTML. What only
  the browser knows (theme, current date, window size) may be shown only
  after that; see `useTheme.ts` and `Footer.tsx`.
  `src/entry-server.test.tsx` checks this for every page.

## Downloads and release notes

The Download page links straight to the files of the newest
[cmd-rest release](https://github.com/snytkine/cmd-rest/releases), and
`/release-notes` shows the notes of all releases. Both are read from
GitHub while the site is built, not in the visitor's browser.

```bash
npm run releases   # needs no token; writes .releases.json, which git ignores
```

- `build/releases.ts` asks GitHub, `src/releases/parse.ts` picks the
  files and `src/releases/notes.ts` cleans up the notes and makes them
  safe. Pages import the result from `virtual:releases`
  (`build/releaseData.ts`).
- The files are found by name (`FILE_NAMES` in `src/releases/parse.ts`).
  Each system gets the newest release that has its file.
- Without `.releases.json`, for example in a new clone, the buttons open
  the releases page on GitHub. The tests never use that file.
- After a release, cmd-rest starts the deployment of this site when all
  files are ready (`update-website.yml` there). After editing the notes of
  a release, start it by hand:

```bash
gh workflow run deploy.yml --repo snytkine/cmdrest-web --ref main
```

## Hero Matrix animation

The home-page hero renders a Matrix-style animation (`src/matrix/`):
binary digits rain down inside a terminal-style canvas, and the words
**CmdRest** and **Test** repeatedly condense out of the falling digits,
hold, then dissolve back into the rain — in an endless loop.

### Settings

All knobs live in [`src/matrix/matrixSettings.ts`](src/matrix/matrixSettings.ts):

| Setting | Default | Meaning |
| --- | --- | --- |
| `speed` | `1` | Global speed multiplier (`2` = twice as fast, `0.5` = half speed). |
| `backgroundColor` | `#1f2937` | Terminal background (dark gray). |
| `headColor` | `#4ade80` | Bright green: drop heads and most word characters. |
| `trailColor` | `#16a34a` | Dark green: trails and the remaining word characters. |
| `fontSize` | `15` | Preferred character cell size in px (auto-shrinks so the widest word always fits). |
| `words` | `['CmdRest', 'Test']` | Words that form out of the rain, one per cycle. |
| `phases` | `rain 2s, form 1.6s, hold 3s, dissolve 1.4s` | Duration of each phase of a word cycle, at `speed: 1`. |
| `toggleButton` | `{ enabled: true, position: ButtonPosition.BOTTOM_RIGHT }` | The accessible "Stop animation" / "Start animation" button. `enabled: false` removes it; `position` is one of `BOTTOM_LEFT`, `BOTTOM_RIGHT`, `BOTTOM_CENTERED`, `TOP_LEFT`, `TOP_RIGHT`, `TOP_CENTERED`. |

Words may only use characters defined in the bitmap font in
`src/matrix/matrixRain.ts` (`C d e m R s t T`); add glyph rows there to
support more letters.

### Starting and stopping

The **Stop animation / Start animation** button (see `toggleButton`
above) is a real button: it can be reached with Tab and used with
Enter/Space, and its label always reflects the current state. Clicking
anywhere inside the animation also toggles it. Visitors with
`prefers-reduced-motion` get a static frame and can opt in with the
button. The smaller Features-page banner deliberately has no button.

The same controls are available programmatically from
[`src/matrix/matrixController.ts`](src/matrix/matrixController.ts):

```ts
import {
  startMatrixAnimation,   // resume (no-op if already running)
  stopMatrixAnimation,    // freeze on the current frame
  toggleMatrixAnimation,  // flip state; returns true when now running
  isMatrixAnimationRunning,
} from './matrix/matrixController';

stopMatrixAnimation();
```

All helpers are safe no-ops while no scene is mounted. For quick
experiments the controller is also exposed on the browser console as
`window.cmdrestMatrix`, e.g. `cmdrestMatrix.stop()` / `cmdrestMatrix.start()`.

## Accessibility

The site targets WCAG 2.2 AA. What is in place, and where:

- **Keyboard**: a "Skip to main content" link is the first tab stop; every
  control is a native link/button; a solid focus ring (`global.css`) is
  visible in both themes; Escape closes the mobile menu.
- **Screen readers**: landmarks (`header`, `nav`, `main`, `footer`), one
  descriptive `<title>` per route (`src/content/pageTitle.ts`), labelled
  switch/menu buttons, decorative graphics hidden with `aria-hidden`.
- **Contrast**: all text/background token pairs are at least 4.5:1 in
  both themes (enforced by `src/accessibility.test.tsx`).
- **Text size**: every font size is in `rem`, so text follows the
  browser's font-size setting and zoom.
- **Motion**: `prefers-reduced-motion` is honoured, and the hero
  animation has the configurable stop/start button described above.

`src/accessibility.test.tsx` runs axe-core on every route plus the
structure, keyboard and contrast checks. When adding a page, add its
path to `ROUTES` there.

## Features page word rain

The Features page opens with a wide strip of flickering alphanumeric
characters (`src/wordrain/`). After a short intro of pure noise the
words **Request**, **Response**, **Assertions** and **Report** condense
out of it one at a time, left to right — each one drawn as pixel art
made of the very same small characters, only brighter, so it reads as a
large word rather than as spelled-out text.

### Settings

All knobs live in [`src/wordrain/wordRainSettings.ts`](src/wordrain/wordRainSettings.ts):

| Setting | Default | Meaning |
| --- | --- | --- |
| `speed` | `1` | Global speed multiplier (`2` = twice as fast, `0.5` = half speed). |
| `height` | `80` | Strip height in px; the width always fills the container. |
| `backgroundColor` | `#1f2937` | Strip background (dark gray). |
| `textColorLight` | `#4ade80` | Bright green: the formed words and about half the field. |
| `textColorDark` | `#16a34a` | Dark green: the rest of the field and a few sparks inside each word. |
| `fontSize` | `7` | Preferred character cell size in px (auto-shrinks so the widest word always fits). |
| `fieldOpacity` | `0.3` | Opacity of the background field — lower it for more contrast against the words. |
| `frameRate` | `30` | Repaint cap in frames per second (the field redraws every cell). |
| `flickerRate` | `12` | How many times per second a field cell re-rolls its character. |
| `words` | `['Request', 'Response', 'Assertions', 'Report']` | Words that form out of the field, one per slot, left to right. |
| `introSeconds` | `2` | Seconds of pure character field before the first word appears. |
| `wordIntervalSeconds` | `1` | Seconds between the *starts* of consecutive words. |
| `phases` | `form 0.45s, hold 0.35s, dissolve 0.45s` | Duration of each phase of a single word, at `speed: 1`. |
| `loopAnimation` | `-1` | Passes through the word list before stopping; negative loops forever. |

Contrast is what makes the words readable: the field is mostly the dark
green (`FIELD_LIGHT_RATIO` in `wordRain.ts`) and dimmed by
`fieldOpacity`, while a word is almost entirely the light green at full
opacity. Raising `fieldOpacity` much above the default makes the letters
dissolve into the noise.

Because one word's full cycle (1.25s) is longer than
`wordIntervalSeconds`, consecutive words briefly overlap — one
dissolving as the next forms, which is what makes the sequence read as a
hand-off. With a positive `loopAnimation` the last word of the last pass
skips its dissolve and stays lit, so the strip freezes on a readable
frame.

Unlike the hero animation, the bitmap font in
[`src/wordrain/glyphFont.ts`](src/wordrain/glyphFont.ts) is complete
(`A–Z`, `a–z`, `0–9` and space), so `words` can be edited freely. A
character the font lacks throws on mount rather than silently blanking
part of the banner.

The strip needs `7 × cellSize` pixels for the glyph rows, so heights
below about 50 leave the words illegible. The cell size is derived from
the strip's width *and* height, so words stay inside the canvas on
phone-sized screens.

### Starting and stopping

Clicking anywhere inside the strip stops it (freezing the current
frame); clicking again restarts it — and a sequence that has already
finished replays from the top. Visitors with `prefers-reduced-motion`
get a static frame with the first word formed and can opt in by
clicking. The animation also pauses on its own while scrolled out of
view.

The same controls are available programmatically from
[`src/wordrain/wordRainController.ts`](src/wordrain/wordRainController.ts):

```ts
import {
  startWordRainAnimation,   // resume, or replay a finished sequence
  stopWordRainAnimation,    // freeze on the current frame
  toggleWordRainAnimation,  // flip state; returns true when now running
  isWordRainAnimationRunning,
} from './wordrain/wordRainController';

stopWordRainAnimation();
```

Each helper takes an optional scene id and defaults to the only mounted
strip; the registry is there so several banners can coexist later. All
helpers are safe no-ops while no scene is mounted, and the controller is
exposed on the console as `window.cmdrestWordRain`.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## Google Analytics

The site reports visitors, page views and a few key clicks to Google
Analytics 4 (`src/analytics/googleAnalytics.ts`). It is active only in
production builds that receive a measurement ID through the
`VITE_GA_MEASUREMENT_ID` build-time variable; local development, tests
and builds without the variable never load Google's script.

### Setup

1. In Google Analytics, open **Admin → Data streams → (your web stream)**
   and copy the **Measurement ID** (`G-XXXXXXXXXX`).
2. In the GitHub repository, open **Settings → Secrets and variables →
   Actions → Variables** and add a repository variable named
   `VITE_GA_MEASUREMENT_ID` with that ID. The deploy workflow passes it
   to `npm run build`; the next deploy turns analytics on.
3. In the same GA data stream, open **Enhanced measurement → ⚙ → Page
   views** and turn off **"Page changes based on browser history
   events"**. The site sends its own `page_view` on every navigation (with
   the correct title, after the page transition); leaving that option on
   counts every navigation twice.

To try it locally against GA (for example with GA's DebugView), run a
production build with the variable set:

```bash
VITE_GA_MEASUREMENT_ID=G-XXXXXXXXXX npm run build && npm run preview
```

### What is sent

| GA event | When | Parameters |
| --- | --- | --- |
| `page_view` | First page and every navigation | `page_location`, `page_title` |
| `download_click` | Download page OS buttons | `os` |
| `outbound_click` | GitHub links (navbar, footer, banner) | `link_id` |
| `cta_click` | Hero and banner buttons | `link_id` |
| `doc_export` | Docs toolbar PDF / Markdown | `format`, `doc_slug` |

Events come from the existing logging calls (`logPageView`,
`logInteraction`) through `onInteraction` listeners, so components never
call analytics directly. To send another interaction, add its action
name to `GA_EVENTS` in `src/analytics/googleAnalytics.ts`. Custom
parameters such as `os` or `link_id` must be registered as custom
dimensions in GA (**Admin → Custom definitions**) to show up in reports.

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.
