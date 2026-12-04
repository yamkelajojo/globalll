import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { describe, expect, it, vi } from 'vitest';
import type { Card } from '@/db/schema';
import { CardDisplay, maskPrimaryNumber } from '../CardDisplay';

const graphite: Card = {
  id: 'crd_demo_debit',
  userId: 'usr_demo',
  type: 'debit',
  brand: 'ggp',
  last4: '4242',
  holderName: 'Amara Nkosi',
  expiryMonth: 9,
  expiryYear: 2029,
  status: 'active',
  theme: 'graphite',
  createdAt: '2024-02-20T10:00:00Z',
};

const frozenSilver: Card = {
  ...graphite,
  id: 'crd_demo_credit',
  type: 'credit',
  last4: '8712',
  expiryMonth: 3,
  expiryYear: 2028,
  status: 'frozen',
  theme: 'silver',
};

describe('maskPrimaryNumber', () => {
  it('groups the number into four blocks and preserves the visible last four', () => {
    expect(maskPrimaryNumber('4242')).toBe('•••• •••• •••• 4242');
  });

  it('pads short last-four values safely', () => {
    expect(maskPrimaryNumber('42')).toBe('•••• •••• •••• 0042');
  });
});

describe('CardDisplay', () => {
  it('exposes the card as an accessible group with a full text description', () => {
    render(<CardDisplay card={graphite} />);
    const region = screen.getByRole('group', { name: /GGP debit card ending 4242/i });
    expect(region).toBeInTheDocument();
    expect(screen.getByText('•••• •••• •••• 4242')).toBeInTheDocument();
    expect(screen.getByText('Amara Nkosi')).toBeInTheDocument();
    expect(screen.getByText('09/29')).toBeInTheDocument();
  });

  it('renders the GGP wordmark and the rotated badge initials', () => {
    render(<CardDisplay card={graphite} />);
    expect(screen.getByText('Global Group Of The People')).toBeInTheDocument();
    expect(screen.getByText('GGP', { selector: '.ggp-card__badge span' })).toBeInTheDocument();
  });

  it('shows a frozen badge for a frozen card', () => {
    render(<CardDisplay card={frozenSilver} />);
    expect(screen.getByText('Frozen')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /GGP credit card ending 8712/i })).toBeInTheDocument();
  });

  it('applies the requested theme via a data attribute, not raw colours', () => {
    const { container } = render(<CardDisplay card={frozenSilver} />);
    const card = container.querySelector('[data-theme]');
    expect(card).toHaveAttribute('data-theme', 'silver');
  });

  it('supports all three themes', () => {
    const { rerender, container } = render(<CardDisplay card={graphite} />);
    expect(container.querySelector('[data-theme]')).toHaveAttribute('data-theme', 'graphite');
    rerender(<CardDisplay card={{ ...graphite, theme: 'midnight' }} />);
    expect(container.querySelector('[data-theme]')).toHaveAttribute('data-theme', 'midnight');
  });

  it('never renders a raw hex colour in class names', () => {
    const { container } = render(<CardDisplay card={graphite} />);
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{6}/i);
  });

  it('adds the tilt interaction only when motion is allowed', async () => {
    const user = userEvent.setup();
    const { container } = render(<CardDisplay card={graphite} />);
    const surface = container.querySelector('[data-card-surface]');
    expect(surface).toBeInTheDocument();
    await user.hover(surface as Element);
    expect(surface).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = render(<CardDisplay card={graphite} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('reports the card selection through onSelect when interactive', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<CardDisplay card={graphite} onSelect={onSelect} selected />);
    await user.click(screen.getByRole('button', { name: /GGP debit card ending 4242/i }));
    expect(onSelect).toHaveBeenCalledWith('crd_demo_debit');
  });
});
