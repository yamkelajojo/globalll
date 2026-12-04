import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Alert } from '../feedback';

const setReducedMotion = (reduced: boolean) => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reduced : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

afterEach(() => {
  setReducedMotion(false);
});

describe('Alert motion', () => {
  it('enters with a motion surface when motion is allowed', () => {
    render(<Alert tone="error">Something went wrong</Alert>);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('data-motion', 'motion');
    expect(alert.className).toContain('motion-feedback');
  });

  it('still announces errors assertively', () => {
    render(<Alert tone="error">Something went wrong</Alert>);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'assertive');
    expect(alert).toHaveTextContent('Something went wrong');
  });

  it('keeps success feedback polite rather than assertive', () => {
    render(<Alert tone="success">Saved</Alert>);
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
  });

  it('animates the success icon only for success', () => {
    const { rerender } = render(<Alert tone="success">Saved</Alert>);
    expect(screen.getByRole('status').querySelector('[data-feedback-icon]')).toHaveAttribute(
      'data-feedback-icon',
      'pop',
    );

    rerender(<Alert tone="info">FYI</Alert>);
    expect(screen.getByRole('status').querySelector('[data-feedback-icon]')).toHaveAttribute(
      'data-feedback-icon',
      'static',
    );
  });

  it('drops the entrance when reduced motion is requested', () => {
    setReducedMotion(true);
    render(<Alert tone="error">Something went wrong</Alert>);
    expect(screen.getByRole('alert')).toHaveAttribute('data-motion', 'reduced');
  });

  it('reduced-motion snapshot is identical with the animation dropped', () => {
    setReducedMotion(true);
    const { container } = render(<Alert tone="success">Saved</Alert>);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('has no accessibility violations', async () => {
    const { axe } = await import('vitest-axe');
    const { container } = render(<Alert tone="error">Something went wrong</Alert>);
    expect(await axe(container)).toHaveNoViolations();
  });
});
