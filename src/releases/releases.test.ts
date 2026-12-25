/** Tests for reading GitHub's releases and for the notes, which are text of strangers. */
import { describe, expect, it } from 'vitest';
import { asset, release, sampleData } from '../test/releases';
import { formatDate, formatSize } from './format';
import { cleanNotes, renderNotes } from './notes';
import { parseReleases } from './parse';

describe('parseReleases', () => {
  it('gives each system the newest version that has its file', () => {
    expect(sampleData.newest).toBe('9.10.0');
    expect(sampleData.downloads.macos).toEqual({
      version: '9.10.0',
      name: 'cmd-rest-9.10.0-macos-aarch64.pkg',
      url: 'https://github.com/snytkine/cmd-rest/releases/download/v9.10.0/cmd-rest-9.10.0-macos-aarch64.pkg',
      size: 26.8 * 1024 * 1024,
      sha256: 'ab12'.repeat(16),
    });
    expect(sampleData.downloads.windows?.version).toBe('9.10.0');
    expect(sampleData.downloads.linux?.version).toBe('9.9.0');
  });

  it('sorts by version, not by date or text', () => {
    const data = parseReleases([release('1.9.0'), release('2.0.0'), release('1.10.0')]);
    expect(data.notes.map((note) => note.version)).toEqual(['2.0.0', '1.10.0', '1.9.0']);
  });

  it('ignores drafts, pre-releases and other tags', () => {
    const data = parseReleases([
      release('3.0.0', { draft: true }),
      release('2.9.0', { prerelease: true }),
      release('2.8.0', { tag_name: 'v2.8.0-beta.1' }),
      release('2.7.0', { tag_name: 'nightly' }),
      release('1.0.0'),
    ]);
    expect(data.newest).toBe('1.0.0');
    expect(data.notes).toHaveLength(1);
  });

  it.each([
    ['another address', { browser_download_url: 'https://example.com/cmd-rest-linux-amd64' }],
    ['a file still being uploaded', { state: 'starter' }],
    ['a file without a size', { size: 0 }],
    ['a size that is no number', { size: '12' }],
  ])('does not offer %s', (_name, changes) => {
    const data = parseReleases([release('1.0.0', { assets: [asset('1.0.0', 'cmd-rest-linux-amd64', changes)] })]);
    expect(data.downloads).toEqual({});
  });

  it('offers a file without a usable checksum', () => {
    for (const digest of [null, 'md5:123', 'sha256:<b>']) {
      const file = asset('1.0.0', 'cmd-rest-linux-amd64', { digest });
      const { linux } = parseReleases([release('1.0.0', { assets: [file] })]).downloads;
      expect(linux?.version).toBe('1.0.0');
      expect(linux).not.toHaveProperty('sha256');
    }
  });

  it('lists no release without notes or date, but keeps its files', () => {
    const data = parseReleases([
      release('1.3.0', { body: '' }),
      release('1.2.0', { body: null }),
      release('1.1.0', { published_at: 'soon' }),
      release('1.0.0', { assets: null }),
    ]);
    expect(data.notes.map((note) => note.version)).toEqual(['1.0.0']);
    expect(data.downloads.linux?.version).toBe('1.3.0');
  });

  it.each([[null], [{ message: 'Not Found' }], [[]], [[null, 'text', 5]]])('rejects an answer without releases: %j', (answer) => {
    expect(() => parseReleases(answer)).toThrow('no releases');
  });
});

describe('cleanNotes', () => {
  const commit = (hash: string): string => `([${hash}](https://github.com/snytkine/cmd-rest/commit/${hash}))`;

  it('removes the version heading, repeated entries, "release" entries and empty sections', () => {
    const notes = [
      '## [2.0.3](https://github.com/x) (2026-12-12)', '', '',
      '### Bug Fixes', '',
      `* **deps:** upgrade ${commit('1d3b5ea')}`,
      `* **deps:** upgrade ${commit('76135cf')}`,
      '', '### Miscellaneous Chores', '',
      `* release 2.0.3 ${commit('2874344')}`,
    ].join('\r\n');
    expect(cleanNotes(notes, '2.0.3')).toBe(`### Bug Fixes\n\n* **deps:** upgrade ${commit('1d3b5ea')}`);
  });

  it('keeps notes that somebody wrote by hand', () => {
    const notes = '## Highlights\n\nFaster start.\n\n### Details\n\n- release notes are on the website';
    expect(cleanNotes(notes, '1.0.0')).toBe(notes);
  });

  it('keeps a heading whose text is in a section below it', () => {
    expect(cleanNotes('## Changes\n\n### Features\n\n* new\n\n## Empty\n\n### Empty too', '1.0.0')).toBe(
      '## Changes\n\n### Features\n\n* new',
    );
  });
});

describe('renderNotes', () => {
  /** The notes as the browser reads them. */
  function show(text: string): HTMLElement {
    const box = document.createElement('div');
    box.innerHTML = renderNotes(text, '1.0.0');
    return box;
  }

  it('shows HTML as text', () => {
    const box = show('* fix <script>alert(1)</script> and <img src=x onerror=alert(1)>\n\n<iframe src="https://x.y"></iframe>\n\n* `<path>`');
    expect(box.querySelector('script, img, iframe, path')).toBeNull();
    expect(box).toHaveTextContent('<script>alert(1)</script> and <img src=x onerror=alert(1)>');
    expect(box).toHaveTextContent('<iframe src="https://x.y"></iframe>');
  });

  it('allows only https links', () => {
    const box = show(
      '[a](javascript:alert(1)) [b](JaVaScRiPt&#58;alert(1)) [c](data:text/html,x) [d](//x.y) [e](http://x.y) [ok](https://x.y/?a="b)',
    );
    expect([...box.querySelectorAll('a')].map((link) => link.textContent)).toEqual(['ok']);
    expect(box.querySelectorAll('[onclick], [onerror], [onmouseover]')).toHaveLength(0);
  });

  it('cannot leave the attribute of a link', () => {
    const link = show('[x](<https://x.y/" onmouseover="alert(1)>)').querySelector('a');
    expect(link?.getAttributeNames()).toEqual(['href', 'rel']);
  });

  it('shows the description instead of an image', () => {
    const box = show('![a "chart"](https://x.y/z.png)');
    expect(box.querySelector('img')).toBeNull();
    expect(box).toHaveTextContent('a "chart"');
  });

  it('puts all headings below the heading of the version', () => {
    expect([...show('# A\n\ntext\n\n### B\n\ntext\n\n##### C\n\ntext').children].map((child) => child.tagName)).toEqual([
      'H3', 'P', 'H3', 'P', 'H4', 'P',
    ]);
  });
});

describe('format', () => {
  it('is the same in every time zone', () => {
    expect(formatDate('2026-12-13T23:59:00Z')).toBe('December 13, 2026');
    expect(formatSize(28_150_234)).toBe('26.8 MB');
  });
});
