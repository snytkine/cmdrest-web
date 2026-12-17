/**
 * Features page: the complete feature catalogue grouped by category.
 * All content comes from `src/content/features.ts`; adding a feature
 * there automatically adds it to this page.
 */
import { groupFeaturesByCategory } from '../content/features';
import { FeatureCard } from '../components/FeatureCard';
import { WordRainScene } from '../wordrain/WordRainScene';

/** "1 feature" / "12 features". */
function featureCount(count: number): string {
  return `${count} ${count === 1 ? 'feature' : 'features'}`;
}

/** The full features listing page. */
export function FeaturesPage(): React.JSX.Element {
  // Map of category name -> features, in declaration order.
  const grouped = groupFeaturesByCategory();

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <h1 className="page-hero__title">Every feature, built for speed</h1>
          <p className="page-hero__lede">
            From zero-code YAML suites to CI/CD-ready execution and vibrant HTML reports — here is
            everything CmdRest can do.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {/* Animated strip: the request → response → assertions → report
              story, spelled out of falling characters. */}
          <div className="wordrain-strip">
            <WordRainScene />
          </div>
          {/* One section per category, preserving content declaration order. */}
          {[...grouped.entries()].map(([category, categoryFeatures]) => (
            <div className="feature-category" key={category}>
              <h2 className="feature-category__title">
                {category}
                {/* Screen readers hear "Assertions: 12 features" instead of
                    "Assertions 12". The hidden text starts with ":" because
                    accessible names drop a leading space inside it. */}
                <span className="sr-only">: {featureCount(categoryFeatures.length)}</span>
                {/* Visual badge with the number of features in this category. */}
                <span className="feature-category__count" aria-hidden="true">
                  {categoryFeatures.length}
                </span>
              </h2>
              {/* role="list": Safari drops list semantics when list-style is none. */}
              <ul className="feature-grid" role="list">
                {categoryFeatures.map((feature) => (
                  <FeatureCard key={feature.id} feature={feature} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
