/**
 * Reads GitHub's list of releases. Nothing in it is trusted: what is not
 * as expected is left out, so the site never links to another place.
 *
 * Runs only while the site is built (`build/releases.ts`).
 */
import type { OsId } from '../content/downloads.ts';
import { renderNotes } from './notes.ts';
import type { ReleaseData, ReleaseDownload, ReleaseDownloads, ReleaseNote } from './types.ts';

/** Address of all releases of cmd-rest. */
const RELEASES_URL = 'https://github.com/snytkine/cmd-rest/releases';

/**
 * The file for each system. The names are given by `release.yml` of
 * cmd-rest; a file with another name is not found.
 */
export const FILE_NAMES: Record<OsId, (version: string) => string> = {
  macos: (version) => `cmd-rest-${version}-macos-aarch64.pkg`,
  windows: () => 'cmd-rest-windows-amd64.exe',
  linux: () => 'cmd-rest-linux-amd64',
};

type Json = Record<string, unknown>;

function isObject(value: unknown): value is Json {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The objects in a list; nothing when it is not a list. */
function objects(value: unknown): Json[] {
  return Array.isArray(value) ? value.filter(isObject) : [];
}

/** The version of a public release, or `undefined` for anything else. */
function versionOf(release: Json): string | undefined {
  if (release.draft !== false || release.prerelease !== false || typeof release.tag_name !== 'string') {
    return undefined;
  }
  return /^v(\d+\.\d+\.\d+)$/.exec(release.tag_name)?.[1];
}

/** Sorts versions, the newest first. */
function newestFirst(a: string, b: string): number {
  return b.localeCompare(a, 'en', { numeric: true });
}

/** The file of a release for one system, when it is there and complete. */
function downloadOf(release: Json, version: string, os: OsId): ReleaseDownload | undefined {
  const name = FILE_NAMES[os](version);
  const url = `${RELEASES_URL}/download/v${version}/${name}`;
  const asset = objects(release.assets).find(
    // GitHub lists a file already while it is being uploaded.
    (file) => file.name === name && file.browser_download_url === url && file.state === 'uploaded',
  );
  if (asset === undefined || typeof asset.size !== 'number' || asset.size <= 0) {
    return undefined;
  }
  const sha256 = typeof asset.digest === 'string' ? /^sha256:([0-9a-f]{64})$/.exec(asset.digest)?.[1] : undefined;
  return { version, name, url, size: asset.size, ...(sha256 === undefined ? {} : { sha256 }) };
}

/** The notes of a release, or `undefined` when nobody wrote any. */
function noteOf(release: Json, version: string): ReleaseNote | undefined {
  const { body, published_at: publishedAt } = release;
  if (typeof body !== 'string' || typeof publishedAt !== 'string' || Number.isNaN(Date.parse(publishedAt))) {
    return undefined;
  }
  const html = renderNotes(body, version);
  return html === '' ? undefined : { version, publishedAt, url: `${RELEASES_URL}/tag/v${version}`, html };
}

/**
 * Makes the release data of the site from the answer of GitHub's API.
 *
 * Each system gets the newest version that has its file: a release is
 * published before its files are built, and one build can fail.
 *
 * @throws When the answer has no release at all, which means that it is wrong.
 */
export function parseReleases(answer: unknown): ReleaseData {
  const releases = objects(answer)
    .map((release) => ({ release, version: versionOf(release) }))
    .filter((entry): entry is { release: Json; version: string } => entry.version !== undefined)
    .sort((a, b) => newestFirst(a.version, b.version));
  const newest = releases[0]?.version;
  if (newest === undefined) {
    throw new Error('GitHub gave no releases of cmd-rest.');
  }

  const downloads: ReleaseDownloads = {};
  for (const os of Object.keys(FILE_NAMES) as OsId[]) {
    for (const { release, version } of releases) {
      const download = downloadOf(release, version, os);
      if (download !== undefined) {
        downloads[os] = download;
        break;
      }
    }
  }
  const notes = releases
    .map(({ release, version }) => noteOf(release, version))
    .filter((note): note is ReleaseNote => note !== undefined);
  return { newest, downloads, notes };
}
