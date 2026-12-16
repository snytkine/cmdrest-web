/**
 * The "Stop animation" / "Start animation" button overlaid on the hero
 * animation. It is a real `<button>`, so it is reachable with Tab and
 * operable with Enter/Space, and its visible text is its accessible
 * name (the label changes with the state, so no `aria-pressed`).
 *
 * Whether it is shown and where it sits is configured in
 * `src/matrix/matrixSettings.ts` (`toggleButton`).
 */
import { ButtonPosition } from '../matrix/matrixRain';

interface AnimationToggleButtonProps {
  /** Whether the animation is currently playing. */
  readonly running: boolean;
  /** Anchor point inside the animation. */
  readonly position: ButtonPosition;
  /** Called when the visitor activates the button. */
  readonly onToggle: () => void;
}

/** CSS modifier class for each configurable position. */
const POSITION_CLASS: Record<ButtonPosition, string> = {
  [ButtonPosition.BOTTOM_LEFT]: 'animation-toggle--bottom-left',
  [ButtonPosition.BOTTOM_RIGHT]: 'animation-toggle--bottom-right',
  [ButtonPosition.BOTTOM_CENTERED]: 'animation-toggle--bottom-centered',
  [ButtonPosition.TOP_LEFT]: 'animation-toggle--top-left',
  [ButtonPosition.TOP_RIGHT]: 'animation-toggle--top-right',
  [ButtonPosition.TOP_CENTERED]: 'animation-toggle--top-centered',
};

/** Pause bars while running, a play triangle while stopped. */
function ToggleIcon({ running }: { readonly running: boolean }): React.JSX.Element {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true" focusable="false">
      {running ? (
        <>
          <rect x="2" y="1.5" width="3.5" height="11" rx="1" />
          <rect x="8.5" y="1.5" width="3.5" height="11" rx="1" />
        </>
      ) : (
        <path d="M3 1.5v11l9-5.5z" />
      )}
    </svg>
  );
}

/** Start/stop control for an animation. */
export function AnimationToggleButton({
  running,
  position,
  onToggle,
}: AnimationToggleButtonProps): React.JSX.Element {
  // An unknown position (e.g. a typo in a JS config) falls back to the default.
  const positionClass = POSITION_CLASS[position] ?? POSITION_CLASS[ButtonPosition.BOTTOM_RIGHT];
  return (
    <button
      type="button"
      className={`animation-toggle ${positionClass}`}
      data-testid="animation-toggle"
      onClick={onToggle}
    >
      <ToggleIcon running={running} />
      {running ? 'Stop animation' : 'Start animation'}
    </button>
  );
}
