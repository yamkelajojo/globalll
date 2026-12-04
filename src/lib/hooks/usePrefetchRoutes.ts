const loaders: Readonly<Record<string, () => Promise<unknown>>> = {
  '/': () => import('@/features/home/HomePage'),
  '/about': () => import('@/features/about/AboutPage'),
  '/signin': () => import('@/features/auth/SignInPage'),
  '/signup': () => import('@/features/auth/SignUpPage'),
  '/dashboard': () => import('@/features/dashboard/DashboardPage'),
  '/wallet': () => import('@/features/wallet/WalletPage'),
  '/settings': () => import('@/features/settings/SettingsPage'),
};

const requested = new Set<string>();

export const prefetchRoute = (path: string): void => {
  const loader = loaders[path];
  if (loader === undefined || requested.has(path)) {
    return;
  }
  requested.add(path);
  void loader().catch(() => {
    requested.delete(path);
  });
};

export const prefetchProps = (
  path: string,
): { onPointerEnter: () => void; onFocus: () => void } => ({
  onPointerEnter: () => {
    prefetchRoute(path);
  },
  onFocus: () => {
    prefetchRoute(path);
  },
});

export const prefetchableRoutes = (): string[] => Object.keys(loaders);
