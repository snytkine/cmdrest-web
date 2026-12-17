/**
 * Home page: hero with the Matrix rain animation, highlighted features,
 * a YAML + CLI demo section, a closing call-to-action banner and a small
 * promo for the sister project DemandDNS.
 */
import { Link } from 'react-router-dom';
import { site } from '../content/site';
import { getHighlightedFeatures } from '../content/features';
import { yamlExample, cliExample } from '../content/snippets';
import { FeatureCard } from '../components/FeatureCard';
import { CodeBlock } from '../components/CodeBlock';
import { SectionHeading } from '../components/SectionHeading';
import { MatrixScene } from '../matrix/MatrixScene';
import { logInteraction } from '../logging';

/** Website of the sister project promoted at the bottom of the page. */
const DEMANDDNS_URL = 'https://demanddns.com';

/** The landing page. */
export function HomePage(): React.JSX.Element {
  /** Logs clicks on the primary hero calls to action. */
  const handleCta = (target: string): void => {
    logInteraction('cta-click', { target });
  };

  return (
    <>
      {/* ---- Hero -------------------------------------------------- */}
      <section className="hero">
        <div className="container hero__inner">
          <div>
            <span className="hero__badge">Open source · Free forever</span>
            <h1 className="hero__title">
              Test REST APIs with <em>zero code</em>, straight from your terminal.
            </h1>
            <p className="hero__lede">{site.description}</p>
            <div className="hero__actions">
              <a
                className="button button--primary"
                href={site.links.releases}
                rel="noreferrer"
                onClick={() => handleCta('download')}
              >
                Download {site.name}
              </a>
              <Link
                className="button button--secondary"
                to="/docs"
                onClick={() => handleCta('docs')}
              >
                Read the docs
              </Link>
            </div>
            <ul className="hero__platforms" aria-label="Supported platforms">
              <li>macOS</li>
              <li>Windows</li>
              <li>Linux</li>
            </ul>
          </div>
          <div className="hero__scene" data-testid="hero-scene">
            <MatrixScene />
          </div>
        </div>
      </section>

      {/* ---- Feature highlights ------------------------------------- */}
      <section className="section">
        <div className="container">
          <SectionHeading
            eyebrow="Why CmdRest"
            title="Everything an API test runner should be"
            lede="Declarative YAML suites, native-binary speed and reports you will actually want to share."
          />
          {/* role="list": Safari drops list semantics when list-style is none. */}
          <ul className="feature-grid" role="list">
            {getHighlightedFeatures().map((feature) => (
              <FeatureCard key={feature.id} feature={feature} />
            ))}
          </ul>
          <p style={{ textAlign: 'center', marginTop: 36 }}>
            <Link to="/features" onClick={() => handleCta('all-features')}>
              See all features →
            </Link>
          </p>
        </div>
      </section>

      {/* ---- YAML / CLI demo ----------------------------------------- */}
      <section className="section section--tight">
        <div className="container">
          <SectionHeading
            eyebrow="How it works"
            title="A test suite is just a YAML file"
            lede="Describe requests and assertions declaratively, then run them with a single native binary."
          />
          <div className="demo">
            <CodeBlock title="users-api.test.yaml" code={yamlExample} />
            <CodeBlock title="terminal" code={cliExample} />
          </div>
        </div>
      </section>

      {/* ---- Closing call to action ------------------------------------ */}
      <section className="section">
        <div className="container">
          <div className="cta-banner">
            <h2 className="cta-banner__title">
              Ready to ship <em>tested</em> APIs?
            </h2>
            <p>
              Grab a native build for macOS, Windows or Linux and run your first suite in minutes.
            </p>
            <div className="cta-banner__actions">
              <a
                className="button button--primary"
                href={site.links.releases}
                rel="noreferrer"
                onClick={() => handleCta('download-banner')}
              >
                Download now
              </a>
              <a
                className="button button--secondary"
                href={site.links.sourceCode}
                target="_blank"
                rel="noreferrer"
                onClick={() => handleCta('github-banner')}
              >
                Star on GitHub
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ---- Promo: sister project ------------------------------------- */}
      {/* A labelled region, so screen-reader users can find (or skip) it
          by landmark and hear its heading as its name. */}
      <section className="section promo-section" aria-labelledby="promo-demanddns-title">
        <div className="container">
          <div className="promo-banner">
            <h2 className="promo-banner__title" id="promo-demanddns-title">
              Need a DNS server for your network?
            </h2>
            <p className="promo-banner__text">
              We created a full-featured DNS server for macOS and Windows. Easy to use GUI, easy
              installation, support for local zones and custom DNS Block Lists.
            </p>
            <p className="promo-banner__link">
              {/* Opens in the same tab (no target), so no new-tab notice needed. */}
              <a href={DEMANDDNS_URL} onClick={() => logInteraction('outbound-click', { target: 'demanddns-promo' })}>
                DemandDNS
              </a>
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
