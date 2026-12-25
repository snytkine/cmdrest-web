/**
 * Release notes page: what changed in each version of cmd-rest, newest
 * first. The notes come from the GitHub releases and are read when the
 * site is built (`build/releases.ts`).
 */
import { Link } from 'react-router-dom';
import { notes as builtNotes } from 'virtual:releases';
import { site } from '../content/site';
import { formatDate } from '../releases/format';
import type { ReleaseNote } from '../releases/types';

interface ReleaseNotesPageProps {
  /** The releases to show; those the site was built with by default. */
  readonly notes?: readonly ReleaseNote[];
}

/** The release notes of all versions. */
export function ReleaseNotesPage({ notes = builtNotes }: ReleaseNotesPageProps): React.JSX.Element {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1 className="page-hero__title">Release notes</h1>
          <p className="page-hero__lede">
            What is new in each version of {site.name}. Get the newest one on the{' '}
            <Link to="/download">Download page</Link>.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container release-notes">
          {notes.map((note) => (
            // The id makes /release-notes#v2.1.0 a link to one version.
            <article key={note.version} className="release" aria-labelledby={`v${note.version}`}>
              <h2 className="release__version" id={`v${note.version}`}>
                Version {note.version}
              </h2>
              <p className="release__meta">
                <time dateTime={note.publishedAt}>{formatDate(note.publishedAt)}</time>
                {' · '}
                <a href={note.url} rel="noreferrer">
                  {note.version} on GitHub
                </a>
              </p>
              {/* Made safe by src/releases/notes.ts. */}
              <div className="markdown" dangerouslySetInnerHTML={{ __html: note.html }} />
            </article>
          ))}
          <p className="download-note">
            {notes.length === 0 ? 'The release notes are on the ' : 'All versions and their files are on the '}
            <a href={site.links.releases} rel="noreferrer">
              GitHub releases page
            </a>
            .
          </p>
        </div>
      </section>
    </>
  );
}
