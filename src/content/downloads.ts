/**
 * Download page content: one card per supported operating system.
 *
 * The files themselves come from the newest cmd-rest release (see
 * `build/releases.ts`), not from here.
 */

/** Identifier of a supported operating system. */
export type OsId = 'macos' | 'windows' | 'linux';

/** A downloadable platform build shown as a card on the Download page. */
export interface DownloadTarget {
  readonly id: OsId;
  /** Human-readable OS name. */
  readonly name: string;
  /** Short note about the build (architectures, install hint). */
  readonly note: string;
}

/** The three supported platforms, in display order. */
export const downloadTargets: readonly DownloadTarget[] = [
  {
    id: 'macos',
    name: 'macOS',
    note: 'Native build for Apple Silicon Macs (M1 and later). Download and run — no runtime needed.',
  },
  {
    id: 'windows',
    name: 'Windows',
    note: 'A single native .exe for Windows. No Java, no installer dependencies, instant startup.',
  },
  {
    id: 'linux',
    name: 'Linux',
    note: 'Static native binaries for popular Linux distributions, ideal for servers and CI runners.',
  },
];
