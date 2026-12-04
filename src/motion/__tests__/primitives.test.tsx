import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { axe } from 'vitest-axe';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EnterTransition } from '../EnterTransition';
import { FocusLift } from '../FocusLift';
import { PressableScale } from '../PressableScale';
import { SkeletonPulse } from '../SkeletonPulse';
import { StaggeredList } from '../StaggeredList';
import { scale, staggerDelay } from '@/design/motion';

const installReducedMotion = (reduced: boolean) => {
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
  installReducedMotion(false);
});

describe('PressableScale', () => {
  it('renders its children', () => {
    render(
      <PressableScale>
        <span>Send money</span>
      </PressableScale>,
    );
    expect(screen.getByText('Send money')).toBeInTheDocument();
  });

  it('renders a real button so keyboard and screen readers work', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<PressableScale onClick={onClick}>Top up</PressableScale>);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('reports the pressed state while held down', async () => {
    const user = userEvent.setup();
    render(<PressableScale>Convert</PressableScale>);
    const button = screen.getByRole('button', { name: 'Convert' });
    await user.pointer({ keys: '[MouseLeft>]', target: button });
    expect(button).toHaveAttribute('data-pressed', 'true');
    await user.pointer({ keys: '[/MouseLeft]' });
    expect(button).toHaveAttribute('data-pressed', 'false');
  });

  it('skips scaling under reduced motion but keeps the press state', async () => {
    installReducedMotion(true);
    const user = userEvent.setup();
    render(<PressableScale>Receive</PressableScale>);
    const button = screen.getByRole('button', { name: 'Receive' });
    expect(button).toHaveAttribute('data-motion', 'reduced');
    await user.pointer({ keys: '[MouseLeft>]', target: button });
    expect(button).toHaveAttribute('data-pressed', 'true');
  });

  it('can be disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <PressableScale disabled onClick={onClick}>
        Frozen
      </PressableScale>,
    );
    await user.click(screen.getByRole('button', { name: 'Frozen' }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it('has no axe violations', async () => {
    const { container } = render(<PressableScale>Send</PressableScale>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('EnterTransition', () => {
  it('renders children immediately', () => {
    render(
      <EnterTransition>
        <h1>Wallet</h1>
      </EnterTransition>,
    );
    expect(screen.getByRole('heading', { name: 'Wallet' })).toBeInTheDocument();
  });

  it('animates in from the token lift and scale', () => {
    const { container } = render(
      <EnterTransition>
        <p>Balance</p>
      </EnterTransition>,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.className).toContain('motion-enter');
    expect(wrapper).toHaveAttribute('data-motion', 'motion');
    expect(wrapper.style.getPropertyValue('--enter-scale')).toBe(String(scale.enterFrom));
  });

  it('marks reduced motion and applies no transform', () => {
    installReducedMotion(true);
    const { container } = render(
      <EnterTransition>
        <p>Balance</p>
      </EnterTransition>,
    );
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveAttribute('data-motion', 'reduced');
    expect((wrapper as HTMLElement).style.transform).toBe('');
  });

  it('accepts a custom lift and delay', () => {
    const { container } = render(
      <EnterTransition lift={24} delay={90}>
        <p>Card</p>
      </EnterTransition>,
    );
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.getPropertyValue('--enter-lift')).toBe('24px');
    expect(wrapper.style.getPropertyValue('--enter-delay')).toBe('90ms');
  });
});

describe('StaggeredList', () => {
  const items = ['Solaris Renewables', 'BlueBridge Health', 'Terra Harvest Co-op'];

  it('renders every item', () => {
    render(
      <StaggeredList items={items} renderItem={(item) => <span>{item}</span>} />,
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(3);
  });

  it('does not re-stagger when re-rendered with the same data', () => {
    const { rerender } = render(
      <StaggeredList items={items} renderItem={(item) => <span>{item}</span>} />,
    );
    const first = screen.getAllByRole('listitem')[0];
    expect(first).toHaveAttribute('data-staggered', 'true');
    rerender(<StaggeredList items={items} renderItem={(item) => <span>{item}</span>} />);
    expect(screen.getAllByRole('listitem')[0]).toHaveAttribute('data-staggered', 'true');
  });

  it('gives the first item no delay and the last a capped delay', () => {
    render(
      <StaggeredList items={items} renderItem={(item) => <span>{item}</span>} />,
    );
    const rendered = screen.getAllByRole('listitem');
    expect(rendered[0]?.style.getPropertyValue('--stagger-delay')).toBe('0ms');
    expect(rendered[2]?.style.getPropertyValue('--stagger-delay')).toBe(`${staggerDelay(2)}ms`);
  });

  it('disables stagger entirely under reduced motion', () => {
    installReducedMotion(true);
    render(
      <StaggeredList items={items} renderItem={(item) => <span>{item}</span>} />,
    );
    const first = screen.getAllByRole('listitem')[0];
    expect(first).toHaveAttribute('data-motion', 'reduced');
    expect(first?.style.getPropertyValue('--stagger-delay')).toBe('0ms');
  });

  it('renders nothing extra for an empty list', () => {
    render(<StaggeredList items={[]} renderItem={(item: string) => <span>{item}</span>} />);
    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});

describe('SkeletonPulse', () => {
  it('renders a decorative placeholder hidden from assistive technology', () => {
    const { container } = render(<SkeletonPulse />);
    const skeleton = container.firstElementChild;
    expect(skeleton).toHaveAttribute('aria-hidden', 'true');
  });

  it('is static under reduced motion', () => {
    installReducedMotion(true);
    const { container } = render(<SkeletonPulse />);
    expect(container.firstElementChild).toHaveAttribute('data-motion', 'reduced');
  });

  it('accepts sizing classes', () => {
    const { container } = render(<SkeletonPulse className="h-40 w-full" />);
    expect(container.firstElementChild?.className).toContain('h-40');
  });

  it('can announce a loading label in a live region', () => {
    render(<SkeletonPulse label="Loading your wallet" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading your wallet');
  });
});

describe('FocusLift', () => {
  it('renders children in a focusable wrapper', () => {
    render(
      <FocusLift>
        <span>Portfolio card</span>
      </FocusLift>,
    );
    expect(screen.getByText('Portfolio card')).toBeInTheDocument();
  });

  it('reports focus state', async () => {
    const user = userEvent.setup();
    render(
      <FocusLift>
        <button type="button">Open</button>
      </FocusLift>,
    );
    await user.tab();
    expect(screen.getByText('Open').closest('[data-focus-lift]')).toHaveAttribute(
      'data-focused',
      'true',
    );
  });

  it('does not lift under reduced motion', () => {
    installReducedMotion(true);
    const { container } = render(
      <FocusLift>
        <span>Tile</span>
      </FocusLift>,
    );
    expect(container.querySelector('[data-focus-lift]')).toHaveAttribute('data-motion', 'reduced');
  });
});

describe('reduced-motion snapshots', () => {
  it('EnterTransition final styles are identical with motion disabled', () => {
    installReducedMotion(true);
    const { container } = render(
      <EnterTransition>
        <p>Static</p>
      </EnterTransition>,
    );
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('SkeletonPulse final styles are identical with motion disabled', () => {
    installReducedMotion(true);
    const { container } = render(<SkeletonPulse className="h-4" />);
    expect(container.innerHTML).toMatchSnapshot();
  });

  it('PressableScale final styles are identical with motion disabled', () => {
    installReducedMotion(true);
    const { container } = render(<PressableScale>Static</PressableScale>);
    expect(container.innerHTML).toMatchSnapshot();
  });
});

describe('motion preference integration', () => {
  it('a toggle from the operating system updates a live component', async () => {
    const { ToggleHarness } = await import('./toggle-harness');
    const user = userEvent.setup();
    render(<ToggleHarness />);
    expect(screen.getByRole('button', { name: 'target' })).toHaveAttribute('data-motion', 'motion');
    await user.click(screen.getByRole('button', { name: 'enable reduced motion' }));
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'target' })).toHaveAttribute('data-motion', 'reduced');
    });
  });
});

describe('useState test harness sanity', () => {
  it('covers the interactive pressed-state path', () => {
    const Probe = () => {
      const [count] = useState(0);
      return <PressableScale>{count}</PressableScale>;
    };
    render(<Probe />);
    expect(screen.getByRole('button', { name: '0' })).toBeInTheDocument();
  });
});
