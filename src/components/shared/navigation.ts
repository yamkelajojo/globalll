import { Coins, Gear, House, SquaresFour, Wallet } from '@/components/ui/icons';
import type { Icon } from '@/components/ui/icons';

export interface NavItem {
  to: string;
  label: string;
  icon: Icon;
  requiresAuth: boolean;
  primary: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Home', icon: House, requiresAuth: false, primary: true },
  { to: '/about', label: 'About', icon: Coins, requiresAuth: false, primary: true },
  { to: '/dashboard', label: 'Dashboard', icon: SquaresFour, requiresAuth: true, primary: true },
  { to: '/wallet', label: 'Wallet', icon: Wallet, requiresAuth: true, primary: true },
  { to: '/settings', label: 'Settings', icon: Gear, requiresAuth: true, primary: false },
];

export const visibleNavItems = (isAuthenticated: boolean): NavItem[] =>
  NAV_ITEMS.filter((item) => !item.requiresAuth || isAuthenticated);

export const tabBarItems = (isAuthenticated: boolean): NavItem[] =>
  visibleNavItems(isAuthenticated).filter((item) => item.primary);
