/**
 * Terminal-styled code block with the classic three window dots and an
 * optional filename/title in the title bar. Used to display YAML suite
 * examples and CLI commands.
 *
 * Accessibility: long lines scroll horizontally, so the code area is
 * keyboard-focusable (arrow keys scroll it; WCAG 2.1.1) and exposed as
 * a region named after the title (e.g. "users-api.test.yaml"), or
 * "Code example" when there is none. The window dots are decorative.
 */
import { useId } from 'react';

/** Props of the {@link CodeBlock} component. */
export interface CodeBlockProps {
  /** The code to display, preserving whitespace. */
  readonly code: string;
  /** Optional filename or label shown in the window title bar. */
  readonly title?: string;
}

/** Renders code inside a dark terminal-window chrome. */
export function CodeBlock({ code, title }: CodeBlockProps): React.JSX.Element {
  const titleId = useId();
  return (
    <div className="code-block">
      <div className="code-block__bar">
        <span className="code-block__dot code-block__dot--red" aria-hidden="true" />
        <span className="code-block__dot code-block__dot--yellow" aria-hidden="true" />
        <span className="code-block__dot code-block__dot--green" aria-hidden="true" />
        {title !== undefined && (
          <span className="code-block__title" id={titleId}>
            {title}
          </span>
        )}
      </div>
      <pre
        className="code-block__body"
        tabIndex={0}
        role="region"
        {...(title !== undefined
          ? { 'aria-labelledby': titleId }
          : { 'aria-label': 'Code example' })}
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}
