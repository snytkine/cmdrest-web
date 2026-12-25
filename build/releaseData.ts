/**
 * The file with the release data, and how the site reads it.
 *
 * `npm run releases` writes the file. The browser build and the static
 * pages both read it, so they show the same. Without it (a new clone,
 * the tests) the site has no release data, and the download buttons open
 * the releases page on GitHub.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Plugin } from 'vite';
import type { ReleaseData } from '../src/releases/types.ts';

/** Where `npm run releases` writes the data. Git ignores it. */
export const RELEASES_FILE = join(resolve(import.meta.dirname, '..'), '.releases.json');

const NO_RELEASES: ReleaseData = { downloads: {}, notes: [] };

/**
 * The file to read. Tests must not depend on what was downloaded last, so
 * they get a file only when they name one in `CMDREST_RELEASES_FILE`.
 */
function currentFile(): string | undefined {
  return process.env.CMDREST_RELEASES_FILE ?? (process.env.VITEST === undefined ? RELEASES_FILE : undefined);
}

/** The release data, or empty data when it was not downloaded. */
export function readReleaseData(file: string | undefined = currentFile()): ReleaseData {
  return file !== undefined && existsSync(file)
    ? (JSON.parse(readFileSync(file, 'utf8')) as ReleaseData)
    : NO_RELEASES;
}

/** When the newest release was published; `undefined` without release data. */
export function lastRelease(data: ReleaseData = readReleaseData()): string | undefined {
  return data.notes.map((note) => note.publishedAt).sort((a, b) => Date.parse(b) - Date.parse(a))[0];
}

const MODULE = 'virtual:releases';

/** Vite plugin: `import { downloads, notes } from 'virtual:releases'`. */
export function releaseDataPlugin(): Plugin {
  return {
    name: 'cmdrest-releases',
    resolveId: (id) => (id === MODULE ? `\0${MODULE}` : undefined),
    load(id) {
      if (id !== `\0${MODULE}`) return undefined;
      const { downloads, notes } = readReleaseData();
      return `export const downloads = ${JSON.stringify(downloads)};\nexport const notes = ${JSON.stringify(notes)};\n`;
    },
  };
}
