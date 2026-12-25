/** The year the site was built (see `define` in vite.config.ts). */
declare const __BUILD_YEAR__: number;

/** The releases of cmd-rest the site was built with (see `build/releaseData.ts`). */
declare module 'virtual:releases' {
  export const downloads: import('./releases/types').ReleaseDownloads;
  export const notes: readonly import('./releases/types').ReleaseNote[];
}

/** Build-time environment variables read by the site (see the README). */
interface ImportMetaEnv {
  /** Google Analytics 4 measurement ID (e.g. G-AB12CD34EF); analytics is off without it. */
  readonly VITE_GA_MEASUREMENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
