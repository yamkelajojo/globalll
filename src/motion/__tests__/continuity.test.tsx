import { act, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ExitTransition } from '../ExitTransition';
import { SharedBalanceCard } from '../SharedBalanceCard';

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
  installAnimations();
  setReducedMotion(false);
  vi.useRealTimers();
});

const installAnimations = () => {
  Object.defineProperty(window.HTMLElement.prototype, 'getAnimations', {
    writable: true,
    configurable: true,
    value(this: HTMLElement) {
      return this.dataset.motion === 'reduced' ? [] : [{ cancel: vi.fn() }];
    },
  });
};

const HARNESS_WAIT = 250;

const ExitHarness = ({ reduced = false }: { reduced?: boolean }) => {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <button type="button" onClick={() => setOpen(false)}>
        close
      </button>
      <ExitTransition open={open} forceReducedMotion={reduced} data-testid="exiting">
        <p>closing content</p>
      </ExitTransition>
    </div>
  );
};

describe('ExitTransition', () => {
  it('renders its children while open', () => {
    render(<ExitHarness />);
    expect(screen.getByText('closing content')).toBeInTheDocument();
  });

  it('keeps the content mounted while the exit plays, then unmounts it', async () => {
    installAnimations();
    vi.useFakeTimers();
    const { getByRole, queryByText } = render(<ExitHarness />);

    act(() => {
      getByRole('button', { name: 'close' }).click();
    });

    expect(queryByText('closing content')).toBeInTheDocument();
    await act(async () => {
      vi.advanceTimersByTime(HARNESS_WAIT);
    });
    expect(queryByText('closing content')).toBeNull();
  });

  it('marks itself as exiting so CSS can run the leave transition', async () => {
    installAnimations();
    const { getByRole } = render(<ExitHarness />);
    const wrapper = screen.getByText('closing content').parentElement;
    expect(wrapper).toHaveAttribute('data-state', 'open');

    act(() => {
      getByRole('button', { name: 'close' }).click();
    });
    expect(wrapper).toHaveAttribute('data-state', 'closing');
  });

  it('unmounts immediately when reduced motion is requested', () => {
    const { getByRole, queryByText } = render(<ExitHarness reduced />);
    act(() => {
      getByRole('button', { name: 'close' }).click();
    });
    expect(queryByText('closing content')).toBeNull();
  });
});

describe('continuity reduced-motion snapshots', () => {
  it('ExitTransition final styles are identical with motion disabled', () => {
    render(
      <ExitTransition open forceReducedMotion>
        <p>Static</p>
      </ExitTransition>,
    );
    expect(document.body.innerHTML).toMatchSnapshot();
  });

  it('SharedBalanceCard final styles are identical with motion disabled', () => {
    setReducedMotion(true);
    const { container } = render(<SharedBalanceCard amountLabel="1,234.50 GGP" />);
    expect(container.innerHTML).toMatchSnapshot();
  });
});

describe('SharedBalanceCard', () => {
  it('renders the formatted balance', () => {
    render(<SharedBalanceCard amountLabel="1,234.50 GGP" />);
    expect(screen.getByText('1,234.50 GGP')).toBeInTheDocument();
  });

  it('is marked as a continuity anchor so the figure can morph across screens', () => {
    render(<SharedBalanceCard amountLabel="1,234.50 GGP" />);
    const figure = screen.getByTestId('shared-balance');
    expect(figure).toHaveAttribute('data-continuity', 'balance');
    expect(figure.style.getPropertyValue('view-transition-name')).toBe('ggp-balance');
  });

  it('replays its change animation when the amount changes', () => {
    const { rerender } = render(<SharedBalanceCard amountLabel="1,234.50 GGP" />);
    const figure = screen.getByTestId('shared-balance');
    expect(figure).toHaveAttribute('data-balance-changed', 'false');

    rerender(<SharedBalanceCard amountLabel="1,300.00 GGP" />);
    expect(screen.getByTestId('shared-balance')).toHaveAttribute('data-balance-changed', 'true');
  });

  it('does not animate the change under reduced motion', () => {
    setReducedMotion(true);
    const { rerender } = render(<SharedBalanceCard amountLabel="1,234.50 GGP" />);
    rerender(<SharedBalanceCard amountLabel="1,300.00 GGP" />);
    const figure = screen.getByTestId('shared-balance');
    expect(figure).toHaveAttribute('data-motion', 'reduced');
    expect(figure).toHaveAttribute('data-balance-changed', 'false');
  });

  it('settles back to its resting state when the animation is done', async () => {
    vi.useFakeTimers();
    const { rerender } = render(<SharedBalanceCard amountLabel="1,234.50 GGP" />);
    rerender(<SharedBalanceCard amountLabel="1,300.00 GGP" />);
    expect(screen.getByTestId('shared-balance')).toHaveAttribute('data-balance-changed', 'true');

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.getByTestId('shared-balance')).toHaveAttribute('data-balance-changed', 'false');
  });

  it('keeps the live region so the new amount is announced once', () => {
    render(<SharedBalanceCard amountLabel="1,234.50 GGP" />);
    expect(screen.getByTestId('shared-balance')).toHaveAttribute('aria-live', 'polite');
  });
});
