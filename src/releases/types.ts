/** The release data the site is built with. */
import type { OsId } from '../content/downloads.ts';

/** A file of a cmd-rest release that visitors can download. */
export interface ReleaseDownload {
  /** Version without the leading `v`, e.g. `2.1.0`. */
  readonly version: string;
  /** File name, e.g. `cmd-rest-linux-amd64`. */
  readonly name: string;
  /** Direct link to the file on GitHub. */
  readonly url: string;
  /** Size in bytes. */
  readonly size: number;
  /** SHA-256 checksum in hexadecimal; absent when GitHub gives none. */
  readonly sha256?: string;
}

/** The newest file for each system; a system without one is absent. */
export type ReleaseDownloads = Partial<Record<OsId, ReleaseDownload>>;

/** The notes of one release. */
export interface ReleaseNote {
  readonly version: string;
  /** When the release was published (ISO 8601). */
  readonly publishedAt: string;
  /** The release on GitHub. */
  readonly url: string;
  /** The notes as safe HTML (see `notes.ts`). */
  readonly html: string;
}

/** Everything the site shows about releases, newest version first. */
export interface ReleaseData {
  /** The newest version, also when it has no files or notes yet; absent without release data. */
  readonly newest?: string;
  readonly downloads: ReleaseDownloads;
  readonly notes: readonly ReleaseNote[];
}
