/**
 * Reads the releases of cmd-rest from GitHub for the download links and
 * the release notes. Run it before `npm run build`:
 *
 *   npm run releases
 *
 * Works without a token; `GITHUB_TOKEN` only raises GitHub's limit of
 * requests, which the workflow shares with others.
 */
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import { FILE_NAMES, parseReleases } from '../src/releases/parse.ts';
import type { OsId } from '../src/content/downloads.ts';
import type { ReleaseData } from '../src/releases/types.ts';
import { RELEASES_FILE } from './releaseData.ts';

const API_URL = 'https://api.github.com/repos/snytkine/cmd-rest/releases?per_page=100';

/** Seconds to wait before each new attempt. */
const WAITS = [2, 5, 15];

/** What tests replace. */
export interface FetchOptions {
  readonly fetch?: typeof fetch;
  readonly wait?: (milliseconds: number) => Promise<unknown>;
  readonly token?: string | undefined;
}

/**
 * Asks GitHub for the releases, a few times when it does not answer.
 *
 * @throws When no attempt gave usable releases. The deployment then stops
 *   and the live site stays as it is.
 */
export async function fetchReleases(options: FetchOptions = {}): Promise<ReleaseData> {
  const { fetch: request = fetch, wait = sleep, token = process.env.GITHUB_TOKEN } = options;
  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = await request(API_URL, {
        headers: {
          Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        signal: AbortSignal.timeout(20_000),
      });
      if (!response.ok) {
        throw new Error(`GitHub answered with status ${String(response.status)}.`);
      }
      return parseReleases(await response.json());
    } catch (error) {
      const seconds = WAITS[attempt];
      if (seconds === undefined) {
        throw new Error('Could not read the releases of cmd-rest from GitHub.', { cause: error });
      }
      await wait(seconds * 1000);
    }
  }
}

/** What was found, with a warning for each system that does not get the newest version. */
export function report(data: ReleaseData): string {
  const { newest } = data;
  const lines = (Object.keys(FILE_NAMES) as OsId[]).map((os) => {
    const version = data.downloads[os]?.version;
    const line = `${os}: ${version ?? 'no file'}`;
    // GitHub shows such a line on the page of the workflow run.
    return version === newest ? line : `::warning::${line}, but the newest release is ${newest ?? 'unknown'}`;
  });
  return [`Release notes: ${String(data.notes.length)}, newest ${newest ?? 'none'}`, ...lines].join('\n');
}

if (import.meta.main) {
  const data = await fetchReleases();
  writeFileSync(RELEASES_FILE, `${JSON.stringify(data, null, 2)}\n`);
  process.stdout.write(`${report(data)}\n`);
}
