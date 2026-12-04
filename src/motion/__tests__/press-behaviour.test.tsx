import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PressableScale } from '../PressableScale';

describe('PressableScale keyboard and pointer behaviour', () => {
  it('is operable with the keyboard', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<PressableScale onClick={onClick}>Send</PressableScale>);

    await user.tab();
    expect(screen.getByRole('button', { name: 'Send' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not mark itself pressed on keyboard activation', async () => {
    const user = userEvent.setup();
    render(<PressableScale>Send</PressableScale>);
    await user.tab();
    await user.keyboard(' ');
    expect(screen.getByRole('button', { name: 'Send' })).toHaveAttribute('data-pressed', 'false');
  });

  it('presses on pointer down and releases on pointer up', () => {
    render(<PressableScale>Send</PressableScale>);
    const button = screen.getByRole('button', { name: 'Send' });

    fireEvent.pointerDown(button);
    expect(button).toHaveAttribute('data-pressed', 'true');

    fireEvent.pointerUp(button);
    expect(button).toHaveAttribute('data-pressed', 'false');
  });

  it('releases when the pointer leaves mid-press', () => {
    render(<PressableScale>Send</PressableScale>);
    const button = screen.getByRole('button', { name: 'Send' });
    fireEvent.pointerDown(button);
    fireEvent.pointerLeave(button);
    expect(button).toHaveAttribute('data-pressed', 'false');
  });

  it('ignores presses when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <PressableScale disabled onClick={onClick}>
        Send
      </PressableScale>,
    );
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});
