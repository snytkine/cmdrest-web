/** Releases as GitHub's API describes them, for tests. No test asks the real GitHub. */
import { parseReleases } from '../releases/parse';

const RELEASES = 'https://github.com/snytkine/cmd-rest/releases';
const MB = 1024 * 1024;

/** A file of a release. */
export function asset(version: string, name: string, changes: object = {}): object {
  return {
    name,
    state: 'uploaded',
    size: 26.8 * MB,
    digest: `sha256:${'ab12'.repeat(16)}`,
    browser_download_url: `${RELEASES}/download/v${version}/${name}`,
    ...changes,
  };
}

/** A public release with a file for every system. */
export function release(version: string, changes: object = {}): object {
  return {
    tag_name: `v${version}`,
    draft: false,
    prerelease: false,
    published_at: '2030-01-02T10:00:00Z',
    body: `## [${version}](https://github.com/x) (2030-01-02)\n\n\n### Features\n\n* something new\n`,
    assets: [
      asset(version, `cmd-rest-${version}-macos-aarch64.pkg`),
      asset(version, 'cmd-rest-windows-amd64.exe'),
      asset(version, 'cmd-rest-linux-amd64'),
    ],
    ...changes,
  };
}

/** The release data of a site with two versions, the newest without a Linux file. */
export const sampleData = parseReleases([
  release('9.9.0'),
  release('9.10.0', {
    published_at: '2030-02-03T10:00:00Z',
    assets: [
      asset('9.10.0', 'cmd-rest-9.10.0-macos-aarch64.pkg'),
      asset('9.10.0', 'cmd-rest-windows-amd64.exe'),
    ],
  }),
]);
