/** Text for file sizes and dates, the same for every visitor and in the static HTML. */

/** A file size as GitHub shows it, e.g. `26.8 MB`. */
export function formatSize(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const DATE = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeZone: 'UTC' });

/** The day of an ISO 8601 date, e.g. `December 13, 2026`. */
export function formatDate(iso: string): string {
  return DATE.format(new Date(iso));
}
