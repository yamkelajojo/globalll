import { beforeEach, describe, expect, it } from 'vitest';
import { getDb, resetDatabase } from '@/db';
import { useWalletStore } from '../walletStore';

const resetWallet = (): void => {
  useWalletStore.setState({
    wallet: null,
    cards: [],
    transactions: [],
    holdings: [],
    dividendSources: [],
    summary: null,
    status: 'idle',
    error: null,
    filter: 'all',
    page: 1,
    balanceVisible: true,
    activeCardId: null,
    lastAction: null,
  });
};

describe('walletStore', () => {
  beforeEach(async () => {
    resetDatabase();
    localStorage.clear();
    resetWallet();
    await useWalletStore.persist.rehydrate();
  });

  it('loads the demo wallet, cards and first transaction page', async () => {
    await useWalletStore.getState().load('usr_demo');
    const state = useWalletStore.getState();
    expect(state.status).toBe('ready');
    expect(state.wallet?.balanceGgpCents).toBe(1_245_000);
    expect(state.cards).toHaveLength(2);
    expect(state.transactions).toHaveLength(32);
    expect(state.holdings).toHaveLength(5);
    expect(state.dividendSources).toHaveLength(5);
  });

  it('selects the active card by default and can switch it', async () => {
    await useWalletStore.getState().load('usr_demo');
    expect(useWalletStore.getState().activeCardId).toBe('crd_demo_debit');
    useWalletStore.getState().selectCard('crd_demo_credit');
    expect(useWalletStore.getState().activeCardId).toBe('crd_demo_credit');
  });

  it('toggles balance visibility without persisting a false hide', async () => {
    useWalletStore.getState().toggleBalance();
    expect(useWalletStore.getState().balanceVisible).toBe(false);
    const raw = localStorage.getItem('ggp.wallet.v1');
    expect(raw === null || !raw.includes('balanceVisible')).toBe(true);
  });

  it('filters transactions by type and resets the page', async () => {
    await useWalletStore.getState().load('usr_demo');
    useWalletStore.getState().setFilter('dividend');
    const state = useWalletStore.getState();
    expect(state.filter).toBe('dividend');
    expect(state.page).toBe(1);
    expect(state.transactions.filter((txn) => txn.type === 'dividend')).toHaveLength(11);
  });

  it('paginates the filtered list', async () => {
    await useWalletStore.getState().load('usr_demo');
    expect(useWalletStore.getState().pageSize).toBe(6);
    useWalletStore.getState().setPage(2);
    expect(useWalletStore.getState().page).toBe(2);
  });

  it('sends a transfer, updating the balance and list atomically', async () => {
    await useWalletStore.getState().load('usr_demo');
    const result = await useWalletStore.getState().send({
      recipient: 'lucas@ggp.app',
      amountGgpCents: 50_000,
      note: 'For the clinic roof',
    });
    const state = useWalletStore.getState();
    expect(result).toBe(true);
    expect(state.error).toBeNull();
    expect(state.wallet?.balanceGgpCents).toBe(1_195_000);
    expect(state.transactions).toHaveLength(33);
    expect(state.transactions[0]?.amountGgpCents).toBe(-50_000);
    expect(getDb().wallets.find((wallet) => wallet.userId === 'usr_lucas')?.balanceGgpCents).toBe(462_300);
  });

  it('reports insufficient funds without mutating state', async () => {
    await useWalletStore.getState().load('usr_demo');
    const before = useWalletStore.getState().wallet?.balanceGgpCents;
    const result = await useWalletStore.getState().send({
      recipient: 'lucas@ggp.app',
      amountGgpCents: 99_999_999,
    });
    expect(result).toBe(false);
    expect(useWalletStore.getState().error).toMatch(/insufficient/i);
    expect(useWalletStore.getState().wallet?.balanceGgpCents).toBe(before);
  });

  it('rejects a self transfer by email', async () => {
    await useWalletStore.getState().load('usr_demo');
    const result = await useWalletStore.getState().send({
      recipient: 'demo@ggp.app',
      amountGgpCents: 1_000,
    });
    expect(result).toBe(false);
    expect(useWalletStore.getState().error).toMatch(/yourself/i);
  });

  it('rejects an unknown member email', async () => {
    await useWalletStore.getState().load('usr_demo');
    const result = await useWalletStore.getState().send({
      recipient: 'ghost@ggp.app',
      amountGgpCents: 1_000,
    });
    expect(result).toBe(false);
    expect(useWalletStore.getState().error).toMatch(/no ggp member/i);
  });

  it('tops up the wallet', async () => {
    await useWalletStore.getState().load('usr_demo');
    const result = await useWalletStore.getState().topUp(250_000);
    expect(result).toBe(true);
    expect(useWalletStore.getState().wallet?.balanceGgpCents).toBe(1_495_000);
  });

  it('rejects an invalid top-up amount', async () => {
    await useWalletStore.getState().load('usr_demo');
    const result = await useWalletStore.getState().topUp(0);
    expect(result).toBe(false);
    expect(useWalletStore.getState().error).toMatch(/amount/i);
  });

  it('converts GGP to fiat and records both legs', async () => {
    await useWalletStore.getState().load('usr_demo');
    const before = useWalletStore.getState().transactions.length;
    const result = await useWalletStore.getState().convert(100_000, 'ZAR', 'ggp_to_fiat');
    expect(result).toBe(true);
    const state = useWalletStore.getState();
    expect(state.transactions.length).toBe(before + 2);
    expect(state.wallet?.balanceGgpCents).toBe(1_242_500);
  });

  it('converts fiat to GGP as a top-up', async () => {
    await useWalletStore.getState().load('usr_demo');
    const result = await useWalletStore.getState().convert(100_000, 'USD', 'fiat_to_ggp');
    expect(result).toBe(true);
    expect(useWalletStore.getState().wallet?.balanceGgpCents).toBe(1_245_000 + 1_851_852);
  });

  it('persists wallet mutations and replays them over the seed after a reload', async () => {
    await useWalletStore.getState().load('usr_demo');
    await useWalletStore.getState().topUp(100_000);
    const balance = useWalletStore.getState().wallet?.balanceGgpCents;

    const raw = localStorage.getItem('ggp.wallet.v1');
    expect(raw).toBeTruthy();
    expect(raw).not.toContain('"companies"');
    expect(raw).not.toContain('"regions"');
    expect(raw).not.toContain('"exchangeRates"');

    const snapshot = localStorage.getItem('ggp.wallet.v1');
    resetDatabase();
    resetWallet();
    if (snapshot !== null) {
      localStorage.setItem('ggp.wallet.v1', snapshot);
    }
    await useWalletStore.persist.rehydrate();
    await useWalletStore.getState().load('usr_demo');
    expect(useWalletStore.getState().wallet?.balanceGgpCents).toBe(balance);
  });

  it('does not duplicate persisted transactions on repeated loads', async () => {
    await useWalletStore.getState().load('usr_demo');
    await useWalletStore.getState().topUp(10_000);
    const count = useWalletStore.getState().transactions.length;
    await useWalletStore.getState().load('usr_demo');
    expect(useWalletStore.getState().transactions.length).toBe(count);
  });

  it('clears errors on demand', async () => {
    await useWalletStore.getState().load('usr_demo');
    await useWalletStore.getState().topUp(-1);
    expect(useWalletStore.getState().error).not.toBeNull();
    useWalletStore.getState().clearError();
    expect(useWalletStore.getState().error).toBeNull();
  });
});
