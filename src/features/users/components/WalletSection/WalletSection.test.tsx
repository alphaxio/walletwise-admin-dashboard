import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import WalletSection from './WalletSection';

vi.mock('@/lib/helpers/canViewTransactions', () => ({ canViewTransactions: () => true }));

afterEach(cleanup);

const base = {
  wallet: { balance: '100', daily_spend_limit: '1000', max_balance: '5000' } as never,
  commissionBalance: 250,
  isLoading: false,
  referralCount: 0,
  userId: 'u1',
  currentAdminId: 'a1',
};

describe('WalletSection savings tile', () => {
  it('shows the savings total and how many plans are active', () => {
    render(<WalletSection {...base} savings={{ totalBalance: 15000, accounts: [{ status: 'active' }, { status: 'completed' }] }} />);
    expect(screen.getByText('Savings Balance (1 active)')).toBeTruthy();
  });

  it('hides the tile when savings could not load', () => {
    render(<WalletSection {...base} savings={null} />);
    expect(screen.queryByText(/Savings Balance/)).toBeNull();
  });
});
