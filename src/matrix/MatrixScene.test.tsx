/**
 * Tests for the MatrixScene component and its start/stop controller.
 *
 * jsdom provides no canvas 2D context, so `getContext` is stubbed with
 * a minimal fake that records nothing but satisfies the drawing calls.
 * This lets the tests exercise the real animation loop, the click
 * toggle and the programmatic controller API.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MatrixScene } from './MatrixScene';
import { matrixSettings } from './matrixSettings';
import { ButtonPosition } from './matrixRain';
import {
  getMatrixAnimationController,
  isMatrixAnimationRunning,
  startMatrixAnimation,
  stopMatrixAnimation,
  toggleMatrixAnimation,
} from './matrixController';
import { captureLogs } from '../test/helpers';
import type { CaptureTransport } from '../test/helpers';

/** Minimal stand-in for CanvasRenderingContext2D. */
function createFakeContext(): CanvasRenderingContext2D {
  return {
    fillStyle: '',
    globalAlpha: 1,
    font: '',
    textAlign: 'center',
    textBaseline: 'middle',
    setTransform: vi.fn(),
    fillRect: vi.fn(),
    fillText: vi.fn(),
  } as unknown as CanvasRenderingContext2D;
}

let fakeContext: CanvasRenderingContext2D;
let capture: CaptureTransport;
let restoreLogs: () => void;

beforeEach(() => {
  fakeContext = createFakeContext();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    fakeContext as unknown as ReturnType<HTMLCanvasElement['getContext']>,
  );
  ({ capture, restore: restoreLogs } = captureLogs());
});

afterEach(() => {
  cleanup();
  restoreLogs();
  vi.restoreAllMocks();
});

describe('MatrixScene', () => {
  it('renders a decorative canvas, hidden from assistive technology, and draws frames on it', () => {
    render(<MatrixScene />);
    const canvas = screen.getByTestId('matrix-scene');
    expect(canvas).toHaveAttribute('aria-hidden', 'true');
    expect(canvas).not.toHaveAttribute('role');
    // The mount warm-up alone paints many characters.
    expect(fakeContext.fillText).toHaveBeenCalled();
    expect(fakeContext.fillRect).toHaveBeenCalled();
  });

  it('starts running on mount and stops when clicked', () => {
    render(<MatrixScene />);
    expect(isMatrixAnimationRunning()).toBe(true);
    fireEvent.click(screen.getByTestId('matrix-scene'));
    expect(isMatrixAnimationRunning()).toBe(false);
    fireEvent.click(screen.getByTestId('matrix-scene'));
    expect(isMatrixAnimationRunning()).toBe(true);
  });

  it('logs a matrix-toggle interaction on click', () => {
    render(<MatrixScene />);
    fireEvent.click(screen.getByTestId('matrix-scene'));
    expect(capture.records).toContainEqual(
      expect.objectContaining({ message: 'matrix-toggle', data: { running: false } }),
    );
  });

  it('exposes the documented programmatic start/stop API', () => {
    render(<MatrixScene />);
    stopMatrixAnimation();
    expect(isMatrixAnimationRunning()).toBe(false);
    startMatrixAnimation();
    expect(isMatrixAnimationRunning()).toBe(true);
    expect(toggleMatrixAnimation()).toBe(false);
    expect(toggleMatrixAnimation()).toBe(true);
  });

  it('exposes the controller on window for console use', () => {
    render(<MatrixScene />);
    expect(window.cmdrestMatrix).toBe(getMatrixAnimationController());
    window.cmdrestMatrix?.stop();
    expect(isMatrixAnimationRunning()).toBe(false);
  });

  it('clears the controller and the window global on unmount', () => {
    const { unmount } = render(<MatrixScene />);
    expect(getMatrixAnimationController()).not.toBeNull();
    unmount();
    expect(getMatrixAnimationController()).toBeNull();
    expect(window.cmdrestMatrix).toBeUndefined();
    // The module-level helpers degrade gracefully with no scene mounted.
    expect(isMatrixAnimationRunning()).toBe(false);
    expect(toggleMatrixAnimation()).toBe(false);
    startMatrixAnimation();
    stopMatrixAnimation();
  });

  it('renders without crashing when no 2D context is available', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    render(<MatrixScene />);
    expect(screen.getByTestId('matrix-scene')).toBeInTheDocument();
    expect(getMatrixAnimationController()).toBeNull();
    // Clicking is a safe no-op without a controller.
    fireEvent.click(screen.getByTestId('matrix-scene'));
  });

  it('does not tell users to click an element that is not keyboard reachable', () => {
    render(<MatrixScene />);
    expect(screen.getByTestId('matrix-scene')).not.toHaveAccessibleName(/click/i);
  });
});

describe('MatrixScene start/stop button', () => {
  it('is shown by default, labelled "Stop animation" while the animation runs', () => {
    render(<MatrixScene />);
    expect(screen.getByRole('button', { name: 'Stop animation' })).toBeInTheDocument();
  });

  it('stops and restarts the animation and updates its label', async () => {
    const user = userEvent.setup();
    render(<MatrixScene />);
    await user.click(screen.getByRole('button', { name: 'Stop animation' }));
    expect(isMatrixAnimationRunning()).toBe(false);
    await user.click(screen.getByRole('button', { name: 'Start animation' }));
    expect(isMatrixAnimationRunning()).toBe(true);
    expect(screen.getByRole('button', { name: 'Stop animation' })).toBeInTheDocument();
  });

  it('works from the keyboard alone (Tab, then Enter or Space)', async () => {
    const user = userEvent.setup();
    render(<MatrixScene />);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Stop animation' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(isMatrixAnimationRunning()).toBe(false);
    // Focus stays on the button, whose name has changed.
    expect(screen.getByRole('button', { name: 'Start animation' })).toHaveFocus();
    await user.keyboard(' ');
    expect(isMatrixAnimationRunning()).toBe(true);
  });

  it('logs a matrix-toggle interaction when used', async () => {
    const user = userEvent.setup();
    render(<MatrixScene />);
    await user.click(screen.getByRole('button', { name: 'Stop animation' }));
    expect(capture.records).toContainEqual(
      expect.objectContaining({ message: 'matrix-toggle', data: { running: false } }),
    );
  });

  it('keeps its label in sync when the animation is controlled elsewhere', () => {
    render(<MatrixScene />);
    act(() => stopMatrixAnimation());
    expect(screen.getByRole('button', { name: 'Start animation' })).toBeInTheDocument();
    act(() => startMatrixAnimation());
    expect(screen.getByRole('button', { name: 'Stop animation' })).toBeInTheDocument();
    // A click on the canvas flips it too.
    fireEvent.click(screen.getByTestId('matrix-scene'));
    expect(screen.getByRole('button', { name: 'Start animation' })).toBeInTheDocument();
  });

  it('offers "Start animation" first when the visitor prefers reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    try {
      render(<MatrixScene />);
      expect(isMatrixAnimationRunning()).toBe(false);
      expect(screen.getByRole('button', { name: 'Start animation' })).toBeInTheDocument();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('is left out when disabled in the settings', () => {
    render(
      <MatrixScene settings={{ ...matrixSettings, toggleButton: { enabled: false, position: ButtonPosition.TOP_LEFT } }} />,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    // The animation itself still runs.
    expect(isMatrixAnimationRunning()).toBe(true);
  });

  it.each(Object.values(ButtonPosition))('is placed according to the %s setting', (position) => {
    render(<MatrixScene settings={{ ...matrixSettings, toggleButton: { enabled: true, position } }} />);
    expect(screen.getByTestId('animation-toggle').className).toContain(
      `animation-toggle--${position.toLowerCase().replace(/_/g, '-')}`,
    );
  });

  it('is enabled and bottom-right in the shipped configuration', () => {
    expect(matrixSettings.toggleButton).toEqual({ enabled: true, position: ButtonPosition.BOTTOM_RIGHT });
  });
});
