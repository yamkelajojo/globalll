import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, expect, it } from 'vitest';
import { Badge, StatusPill } from '../badge';
import { Alert, EmptyState } from '../feedback';

describe('StatusPill', () => {
  it('pairs colour with a text label so status is never colour-only', () => {
    render(<StatusPill tone="success">Completed</StatusPill>);
    const pill = screen.getByText('Completed').closest('[data-tone]');
    expect(pill).toBeInTheDocument();
    expect(pill?.textContent).toBe('Completed');
  });

  it('renders the pending tone with an icon and label', () => {
    render(<StatusPill tone="warning">Pending</StatusPill>);
    expect(screen.getByText('Pending')).toBeInTheDocument();
  });
});

describe('Badge', () => {
  it('renders a neutral label', () => {
    render(<Badge>Quarterly</Badge>);
    expect(screen.getByText('Quarterly')).toBeInTheDocument();
  });
});

describe('Alert', () => {
  it('renders an error alert with an assertive live region role', () => {
    render(<Alert tone="error">Insufficient funds.</Alert>);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Insufficient funds.');
  });

  it('renders success feedback in a status region', () => {
    render(<Alert tone="success">Transfer sent.</Alert>);
    expect(screen.getByRole('status')).toHaveTextContent('Transfer sent.');
  });

  it('has no axe violations', async () => {
    const { container } = render(<Alert tone="info">Rates update daily at 00:00 UTC.</Alert>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('EmptyState', () => {
  it('renders a heading, description and optional action', () => {
    render(
      <EmptyState
        title="No transactions yet"
        description="Your activity will appear here once you send or receive GGP."
        action={<button type="button">Top up</button>}
      />,
    );
    expect(screen.getByRole('heading', { name: 'No transactions yet' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Top up' })).toBeInTheDocument();
  });
});
