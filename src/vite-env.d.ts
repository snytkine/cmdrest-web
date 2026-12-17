/** Build-time environment variables read by the site (see the README). */
interface ImportMetaEnv {
  /** Google Analytics 4 measurement ID (e.g. G-AB12CD34EF); analytics is off without it. */
  readonly VITE_GA_MEASUREMENT_ID?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
