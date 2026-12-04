import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { Transaction } from '@/db/schema';
import { TransactionList } from '../TransactionList';

const make = (overrides: Partial<Transaction>): Transaction => ({
  id: 'txn_01',
  userId: 'usr_demo',
  walletId: 'wlt_demo',
  type: 'topup',
  status: 'completed',
  amountGgpCents: 10_000,
  balanceAfterGgpCents: 100_000,
  counterpartyName: null,
  counterpartyUserId: null,
  companyId: null,
  description: 'Top-up',
  createdAt: '2026-11-01T09:00:00Z',
  ...overrides,
});

const items: Transaction[] = [
  make({ id: 'txn_a', type: 'dividend', amountGgpCents: 2_450, description: 'Solaris Renewables quarterly dividend', companyId: 'cmp_solaris' }),
  make({ id: 'txn_b', type: 'transfer_out', amountGgpCents: -42_000, counterpartyName: 'Omar Haddad', description: 'Transfer to Omar Haddad' }),
  make({ id: 'txn_c', type: 'withdrawal', amountGgpCents: -12_000, description: 'Withdrawal to linked bank account' }),
];

describe('TransactionList', () => {
  it('renders a table with one row per transaction', () => {
    render(
      <TransactionList
        transactions={items}
        filter="all"
        onFilterChange={vi.fn()}
        page={1}
        pageCount={1}
        onPageChange={vi.fn()}
      />,
    );
    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(items.length + 1);
  });

  it('formats signed amounts with plus and minus signs', () => {
    render(
      <TransactionList
        transactions={items}
        filter="all"
        onFilterChange={vi.fn()}
        page={1}
        pageCount={1}
        onPageChange={vi.fn()}
      />,
    );
    expect(screen.getByText('+24.50 GGP')).toBeInTheDocument();
    expect(screen.getByText('−420.00 GGP')).toBeInTheDocument();
  });

  it('labels every transaction type in readable text', () => {
    render(
      <TransactionList
        transactions={items}
        filter="all"
        onFilterChange={vi.fn()}
        page={1}
        pageCount={1}
        onPageChange={vi.fn()}
      />,
    );
    expect(screen.getByText('Dividend')).toBeInTheDocument();
    expect(screen.getByText('Transfer out')).toBeInTheDocument();
    expect(screen.getByText('Withdrawal')).toBeInTheDocument();
  });

  it('changes the filter through a labelled select', async () => {
    const user = userEvent.setup();
    const onFilterChange = vi.fn();
    render(
      <TransactionList
        transactions={items}
        filter="all"
        onFilterChange={onFilterChange}
        page={1}
        pageCount={1}
        onPageChange={vi.fn()}
      />,
    );
    await user.selectOptions(screen.getByLabelText(/filter transactions/i), 'dividend');
    expect(onFilterChange).toHaveBeenCalledWith('dividend');
  });

  it('shows a designed empty state with an action when nothing matches', () => {
    render(
      <TransactionList
        transactions={[]}
        filter="conversion_in"
        onFilterChange={vi.fn()}
        page={1}
        pageCount={1}
        onPageChange={vi.fn()}
        onResetFilter={vi.fn()}
      />,
    );
    expect(screen.getByRole('heading', { name: /no transactions yet/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /show all activity/i })).toBeInTheDocument();
  });

  it('paginates through pages', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    render(
      <TransactionList
        transactions={items}
        filter="all"
        onFilterChange={vi.fn()}
        page={1}
        pageCount={3}
        onPageChange={onPageChange}
      />,
    );
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /next page/i }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('disables previous on the first page and next on the last page', () => {
    const { rerender } = render(
      <TransactionList
        transactions={items}
        filter="all"
        onFilterChange={vi.fn()}
        page={1}
        pageCount={2}
        onPageChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: /previous page/i })).toBeDisabled();

    rerender(
      <TransactionList
        transactions={items}
        filter="all"
        onFilterChange={vi.fn()}
        page={2}
        pageCount={2}
        onPageChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: /next page/i })).toBeDisabled();
  });

  it('marks a pending transaction with text, not colour alone', () => {
    render(
      <TransactionList
        transactions={[make({ id: 'txn_p', type: 'dividend', status: 'pending', amountGgpCents: 2_900 })]}
        filter="all"
        onFilterChange={vi.fn()}
        page={1}
        pageCount={1}
        onPageChange={vi.fn()}
      />,
    );
    const row = screen.getByRole('row', { name: /pending/i });
    expect(within(row).getByText('Pending')).toBeInTheDocument();
  });
});
