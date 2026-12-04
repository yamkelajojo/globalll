import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetDatabase } from '@/db';
import { useWalletStore } from '@/app/stores/walletStore';
import { SendSheet, TopUpSheet, ConvertSheet } from '../WalletActions';

const baseProps = {
  open: true,
  onOpenChange: vi.fn(),
};

describe('SendSheet', () => {
  beforeEach(() => {
    resetDatabase();
    useWalletStore.setState({
      wallet: null,
      transactions: [],
      status: 'idle',
      error: null,
      lastAction: null,
    });
    void useWalletStore.getState().load('usr_demo');
  });

  it('renders labelled recipient and amount fields', async () => {
    render(<SendSheet {...baseProps} />);
    expect(await screen.findByLabelText(/recipient/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/amount/i)).toBeInTheDocument();
  });

  it('validates an empty submission', async () => {
    const user = userEvent.setup();
    render(<SendSheet {...baseProps} />);
    await user.click(screen.getByRole('button', { name: /send ggp/i }));
    expect(await screen.findByText('Enter a recipient email or name.')).toBeInTheDocument();
  });

  it('sends GGP and confirms success', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<SendSheet open onOpenChange={onOpenChange} />);
    await user.type(await screen.findByLabelText(/recipient/i), 'lucas@ggp.app');
    await user.type(screen.getByLabelText(/amount/i), '50');
    await user.click(screen.getByRole('button', { name: /send ggp/i }));
    await waitFor(() => {
      expect(useWalletStore.getState().wallet?.balanceGgpCents).toBe(1_240_000);
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('surfaces an insufficient funds error and keeps the sheet open', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<SendSheet open onOpenChange={onOpenChange} />);
    await user.type(await screen.findByLabelText(/recipient/i), 'lucas@ggp.app');
    await user.type(screen.getByLabelText(/amount/i), '99999');
    await user.click(screen.getByRole('button', { name: /send ggp/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/insufficient/i);
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('rejects an amount with three decimal places', async () => {
    const user = userEvent.setup();
    render(<SendSheet {...baseProps} />);
    await user.type(await screen.findByLabelText(/recipient/i), 'lucas@ggp.app');
    await user.type(screen.getByLabelText(/amount/i), '1.234');
    await user.click(screen.getByRole('button', { name: /send ggp/i }));
    expect(await screen.findByText('Enter an amount with up to 2 decimals.')).toBeInTheDocument();
  });
});

describe('TopUpSheet', () => {
  beforeEach(() => {
    resetDatabase();
    useWalletStore.setState({ wallet: null, transactions: [], status: 'idle', error: null });
    void useWalletStore.getState().load('usr_demo');
  });

  it('offers quick amounts and tops up the balance', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<TopUpSheet open onOpenChange={onOpenChange} />);
    await user.click(await screen.findByRole('button', { name: '250 GGP' }));
    await user.click(screen.getByRole('button', { name: /add funds/i }));
    await waitFor(() => {
      expect(useWalletStore.getState().wallet?.balanceGgpCents).toBe(1_270_000);
    });
    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it('validates a zero amount', async () => {
    const user = userEvent.setup();
    render(<TopUpSheet {...baseProps} />);
    const input = await screen.findByLabelText(/amount/i);
    await user.clear(input);
    await user.type(input, '0');
    await user.click(screen.getByRole('button', { name: /add funds/i }));
    await waitFor(() => {
      expect(useWalletStore.getState().error).toMatch(/amount/i);
    });
  });
});

describe('ConvertSheet', () => {
  beforeEach(() => {
    resetDatabase();
    useWalletStore.setState({ wallet: null, transactions: [], status: 'idle', error: null });
    void useWalletStore.getState().load('usr_demo');
  });

  it('shows the live rate for the chosen currency', async () => {
    render(<ConvertSheet {...baseProps} />);
    expect(await screen.findByText(/1 GGP = 1\.000 ZAR/)).toBeInTheDocument();
  });

  it('converts GGP into the selected currency', async () => {
    const user = userEvent.setup();
    render(<ConvertSheet {...baseProps} />);
    await user.type(await screen.findByLabelText(/amount/i), '1000');
    await user.click(screen.getByRole('button', { name: /convert/i }));
    await waitFor(() => {
      expect(useWalletStore.getState().wallet?.balanceGgpCents).toBe(1_242_500);
    });
  });

  it('toggles direction to buy GGP with fiat', async () => {
    const user = userEvent.setup();
    render(<ConvertSheet {...baseProps} />);
    await user.click(await screen.findByRole('button', { name: /buy ggp/i }));
    await user.type(screen.getByLabelText(/amount/i), '1000');
    await user.click(screen.getByRole('button', { name: /convert/i }));
    await waitFor(() => {
      expect(useWalletStore.getState().wallet?.balanceGgpCents).toBe(1_345_000);
    });
  });
});
