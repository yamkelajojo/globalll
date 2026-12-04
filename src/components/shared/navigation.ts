import { Coins, Home, LayoutDashboard, Settings, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  requiresAuth: boolean;
  primary: boolean;
}

export const NAV_ITEMS: readonly NavItem[] = [
  { to: '/', label: 'Home', icon: Home, requiresAuth: false, primary: true },
  { to: '/about', label: 'About', icon: Coins, requiresAuth: false, primary: true },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, requiresAuth: true, primary: true },
  { to: '/wallet', label: 'Wallet', icon: Wallet, requiresAuth: true, primary: true },
  { to: '/settings', label: 'Settings', icon: Settings, requiresAuth: true, primary: false },
];

export const visibleNavItems = (isAuthenticated: boolean): NavItem[] =>
  NAV_ITEMS.filter((item) => !item.requiresAuth || isAuthenticated);

export const tabBarItems = (isAuthenticated: boolean): NavItem[] =>
  visibleNavItems(isAuthenticated).filter((item) => item.primary);
