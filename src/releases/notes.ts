/**
 * Turns the notes release-please writes for a release into HTML for the
 * release notes page.
 *
 * The notes hold commit messages, also of outside contributors, so they
 * are not trusted: HTML in them is shown as text, only `https://` links
 * become links, and images are replaced by their description.
 *
 * Runs only while the site is built (`build/releases.ts`), so the browser
 * gets the finished HTML.
 */
import { Marked } from 'marked';
import type { Tokens } from 'marked';

/** Longest text that is read, so one release cannot flood the page. */
const MAX_LENGTH = 50_000;

/** The link to the commit that ends each entry; the only difference between repeated entries. */
const COMMIT_LINK = /\s*\(\[[0-9a-f]{7,40}\]\([^)]*\)\)/g;

/** A heading line, with its level. */
const HEADING = /^(#{1,6})\s+(.*)$/;

/** An entry of a list, with its text. */
const ENTRY = /^[*-]\s+(.*)$/;

/** An entry that only says that the version was released. */
const RELEASE_ENTRY = /^(?:\*\*[^*]+\*\*\s*)?release v?\d+\.\d+\.\d+\S*$/i;

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Removes headings that have nothing below them. */
function withoutEmptySections(lines: readonly string[]): string[] {
  const kept: string[] = [];
  let hasText = false;
  let nextLevel = 0;
  // From the end, so each heading knows what follows it.
  for (const line of lines.toReversed()) {
    const level = HEADING.exec(line)?.[1]?.length;
    if (level === undefined) {
      hasText ||= line.trim() !== '';
    } else {
      // Below this heading is text, or a section of its own.
      if (!hasText && nextLevel <= level) continue;
      hasText = false;
      nextLevel = level;
    }
    kept.push(line);
  }
  return kept.toReversed();
}

/**
 * Removes what says nothing to a reader: the first heading, which repeats
 * the version and date, entries that differ only in their commit, "release
 * 1.2.3" entries, and sections that are empty after that.
 */
export function cleanNotes(markdown: string, version: string): string {
  const seen = new Set<string>();
  let atStart = true;
  const lines = markdown.slice(0, MAX_LENGTH).split(/\r\n?|\n/).filter((line) => {
    if (atStart && line.trim() !== '') {
      atStart = false;
      if (HEADING.exec(line)?.[2]?.includes(version) === true) return false;
    }
    const entry = ENTRY.exec(line)?.[1];
    if (entry === undefined) return true;
    const text = entry.replace(COMMIT_LINK, '').trim();
    if (RELEASE_ENTRY.test(text) || seen.has(text)) return false;
    seen.add(text);
    return true;
  });
  return withoutEmptySections(lines).join('\n').trim();
}

/** Markdown for text that is not trusted. */
const markdown = new Marked({
  renderer: {
    html: ({ text }: Tokens.HTML | Tokens.Tag): string => escapeHtml(text),
    heading({ tokens, depth }: Tokens.Heading): string {
      // The page has the title as h1 and the version as h2. No ids: every release has "Features".
      const level = depth <= 3 ? 3 : 4;
      return `<h${level}>${this.parser.parseInline(tokens)}</h${level}>\n`;
    },
    link({ href, tokens }: Tokens.Link): string {
      const inner = this.parser.parseInline(tokens);
      return /^https:\/\//i.test(href) ? `<a href="${escapeHtml(href)}" rel="noreferrer">${inner}</a>` : inner;
    },
    image: ({ text }: Tokens.Image): string => escapeHtml(text),
  },
});

/** The notes of a release as safe HTML; empty when there is nothing to say. */
export function renderNotes(text: string, version: string): string {
  return markdown.parse(cleanNotes(text, version), { async: false }).trim();
}
