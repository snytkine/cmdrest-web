/** Tests for asking GitHub and for the file with the release data. */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { release, sampleData } from '../src/test/releases';
import { lastRelease, readReleaseData, releaseDataPlugin } from './releaseData';
import { fetchReleases, report } from './releases';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('fetchReleases', () => {
  const wait = (): Promise<void> => Promise.resolve();

  it('reads the releases, with the token when there is one', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(() => Promise.resolve(Response.json([release('1.0.0')])));
    expect((await fetchReleases({ fetch, wait, token: 'secret' })).newest).toBe('1.0.0');
    expect(fetch.mock.calls[0]?.[0]).toBe('https://api.github.com/repos/snytkine/cmd-rest/releases?per_page=100');
    expect(fetch.mock.calls[0]?.[1]?.headers).toHaveProperty('Authorization', 'Bearer secret');
    await fetchReleases({ fetch, wait, token: '' });
    expect(fetch.mock.calls[1]?.[1]?.headers).not.toHaveProperty('Authorization');
  });

  it('tries again when GitHub does not answer', async () => {
    const fetch = vi
      .fn<typeof globalThis.fetch>()
      .mockRejectedValueOnce(new Error('no network'))
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(Response.json([release('1.0.0')]));
    expect((await fetchReleases({ fetch, wait })).newest).toBe('1.0.0');
  });

  it('gives up after four attempts, and tells why', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(() => Promise.resolve(new Response('', { status: 403 })));
    await expect(fetchReleases({ fetch, wait })).rejects.toMatchObject({
      message: expect.stringContaining('Could not read the releases') as string,
      cause: { message: 'GitHub answered with status 403.' },
    });
    expect(fetch).toHaveBeenCalledTimes(4);
  });
});

describe('report', () => {
  it('warns about a system that does not get the newest version', () => {
    expect(report(sampleData).split('\n')).toEqual([
      'Release notes: 2, newest 9.10.0',
      'macos: 9.10.0',
      'windows: 9.10.0',
      '::warning::linux: 9.9.0, but the newest release is 9.10.0',
    ]);
    expect(report({ newest: '1.0.0', downloads: {}, notes: [] })).toContain('::warning::macos: no file');
  });
});

describe('the release data file', () => {
  it('is not read by tests that do not name one, nor needed', () => {
    expect(readReleaseData()).toEqual({ downloads: {}, notes: [] });
    expect(readReleaseData(join(tmpdir(), 'no-such-cmdrest-file.json'))).toEqual({ downloads: {}, notes: [] });
    expect(lastRelease()).toBeUndefined();
  });

  it('becomes a module of the site', () => {
    const folder = mkdtempSync(join(tmpdir(), 'cmdrest-releases-'));
    try {
      const file = join(folder, 'releases.json');
      writeFileSync(file, JSON.stringify(sampleData));
      vi.stubEnv('CMDREST_RELEASES_FILE', file);
      expect(lastRelease()).toBe('2030-02-03T10:00:00Z');
      const { resolveId, load } = releaseDataPlugin() as unknown as {
        resolveId: (id: string) => string | undefined;
        load: (id: string) => string | undefined;
      };
      expect(load(resolveId('virtual:releases') ?? '')).toContain('export const downloads = {"macos":');
      expect(resolveId('react')).toBeUndefined();
      expect(load('react')).toBeUndefined();
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
