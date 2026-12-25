/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { releaseDataPlugin } from './build/releaseData.ts';

/**
 * Vite configuration for the CmdRest promotional website.
 *
 * - `react()` enables the React fast-refresh plugin and JSX transform.
 * - `releaseDataPlugin()` gives the pages the releases of cmd-rest.
 * - The `test` block configures Vitest (unit test runner):
 *   - `environment: 'jsdom'` simulates a browser DOM so React components
 *     can be rendered and asserted against in tests.
 *   - `setupFiles` runs global test setup (jest-dom matchers, mocks);
 *     the polyfills come first because they must load before React DOM.
 *   - `coverage` uses the V8 provider and only measures `src/` files,
 *     excluding type-only files and the app entry point (bootstrap code
 *     that cannot be meaningfully unit tested).
 */
export default defineConfig({
  plugins: [react(), releaseDataPlugin()],
  // The static pages and the browser code must agree on it; see Footer.tsx.
  define: { __BUILD_YEAR__: String(new Date().getFullYear()) },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/polyfills.ts', './src/test/setup.ts'],
    css: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}', 'build/**/*.ts'],
      exclude: [
        // Type declaration and pure-type files contain no runtime code.
        'src/**/*.d.ts',
        // The entry point only mounts the React tree; it is exercised
        // implicitly by every component test.
        'src/main.tsx',
        // Test helpers are not production code.
        'src/test/**',
      ],
    },
  },
});
