/**
 * Accessibility tests for the animation start/stop button: it must be a
 * real, named, keyboard-operable button whose label tracks the state
 * and whose position follows the configuration.
 */
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AnimationToggleButton } from './AnimationToggleButton';
import { ButtonPosition } from '../matrix/matrixRain';

describe('AnimationToggleButton', () => {
  it('is a native button named "Stop animation" while running', () => {
    render(<AnimationToggleButton running position={ButtonPosition.BOTTOM_RIGHT} onToggle={vi.fn()} />);
    const button = screen.getByRole('button', { name: 'Stop animation' });
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('is named "Start animation" while stopped', () => {
    render(
      <AnimationToggleButton running={false} position={ButtonPosition.BOTTOM_RIGHT} onToggle={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'Start animation' })).toBeInTheDocument();
  });

  it('hides its decorative icon from assistive technology', () => {
    render(<AnimationToggleButton running position={ButtonPosition.TOP_LEFT} onToggle={vi.fn()} />);
    expect(screen.getByRole('button').querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('uses its visible text as the accessible name (no aria-label override)', () => {
    render(<AnimationToggleButton running position={ButtonPosition.TOP_LEFT} onToggle={vi.fn()} />);
    const button = screen.getByRole('button');
    expect(button).not.toHaveAttribute('aria-label');
    expect(button).toHaveTextContent('Stop animation');
  });

  it('can be reached with Tab and activated with Enter and Space', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    render(<AnimationToggleButton running position={ButtonPosition.BOTTOM_LEFT} onToggle={onToggle} />);
    await user.tab();
    expect(screen.getByRole('button')).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onToggle).toHaveBeenCalledTimes(2);
  });

  it.each([
    [ButtonPosition.BOTTOM_LEFT, 'animation-toggle--bottom-left'],
    [ButtonPosition.BOTTOM_RIGHT, 'animation-toggle--bottom-right'],
    [ButtonPosition.BOTTOM_CENTERED, 'animation-toggle--bottom-centered'],
    [ButtonPosition.TOP_LEFT, 'animation-toggle--top-left'],
    [ButtonPosition.TOP_RIGHT, 'animation-toggle--top-right'],
    [ButtonPosition.TOP_CENTERED, 'animation-toggle--top-centered'],
  ])('places the button for %s', (position, className) => {
    render(<AnimationToggleButton running position={position} onToggle={vi.fn()} />);
    expect(screen.getByTestId('animation-toggle')).toHaveClass(className);
  });

  it('falls back to the bottom-right corner for an unknown position', () => {
    render(
      <AnimationToggleButton
        running
        position={'MIDDLE' as unknown as ButtonPosition}
        onToggle={vi.fn()}
      />,
    );
    expect(screen.getByTestId('animation-toggle')).toHaveClass('animation-toggle--bottom-right');
  });
});
