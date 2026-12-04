import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../button';

describe('Button', () => {
  it('renders an accessible button with its label', () => {
    render(<Button>Send money</Button>);
    expect(screen.getByRole('button', { name: 'Send money' })).toBeInTheDocument();
  });

  it('defaults to type="button" so it never submits a form by accident', () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveAttribute('type', 'button');
  });

  it('calls onClick when activated by keyboard', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Top up</Button>);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not fire when disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Convert
      </Button>,
    );
    await user.click(screen.getByRole('button', { name: 'Convert' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('exposes busy state without changing its accessible name', () => {
    render(<Button isLoading>Sending</Button>);
    const button = screen.getByRole('button', { name: 'Sending' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toBeDisabled();
  });

  it('renders its child element when asChild is set', () => {
    render(
      <Button asChild>
        <a href="/about">Learn more</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Learn more' });
    expect(link).toHaveAttribute('href', '/about');
    expect(link.className).toContain('bg-[var(--color-accent)]');
  });

  it('applies variant classes without raw colour utilities', () => {
    render(<Button variant="secondary">Learn more</Button>);
    const button = screen.getByRole('button', { name: 'Learn more' });
    expect(button.className).not.toMatch(/bg-(gray|slate|zinc|neutral)-\d/);
    expect(button.className).not.toMatch(/#[0-9a-f]{3,6}/i);
  });
});
