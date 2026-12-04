import { SignOut } from '@/components/ui/icons';
import { Suspense, useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuthStore, waitForAuthHydration } from '@/app/stores/authStore';
import { Button } from '@/components/ui/button';
import { ScreenTransition } from '@/motion/ScreenTransition';
import { SkeletonPulse } from '@/motion/SkeletonPulse';
import { prefetchProps } from '@/lib/hooks/usePrefetchRoutes';
import { cn } from '@/lib/utils/cn';
import { BrandMark } from './BrandMark';
import { tabBarItems, visibleNavItems } from './navigation';

const PageFallback = () => (
  <div className="mx-auto flex w-full max-w-[var(--layout-max)] flex-col gap-3 px-4 py-12">
    <SkeletonPulse className="h-8 w-2/3" label="Loading page" />
    <SkeletonPulse className="h-32 w-full rounded-[var(--r-card)]" />
  </div>
);

const initialsOf = (displayName: string): string =>
  displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

export const AppShell = () => {
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  const signOut = useAuthStore((state) => state.signOut);
  const navigate = useNavigate();
  const location = useLocation();
  const isAuthenticated = status === 'authenticated' && user !== null;

  useEffect(() => {
    void waitForAuthHydration();
  }, []);

  const items = visibleNavItems(isAuthenticated);
  const tabs = tabBarItems(isAuthenticated);

  const handleSignOut = async (): Promise<void> => {
    await signOut();
    void navigate('/');
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--color-bg)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="sticky top-0 z-30 border-b border-[var(--color-hairline)] bg-[color-mix(in_srgb,var(--color-bg)_82%,transparent)] backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-[var(--layout-max)] items-center justify-between gap-4 px-4 py-3 md:px-6">
          <BrandMark />

          <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                {...prefetchProps(item.to)}
                className={({ isActive }) =>
                  cn(
                    'rounded-[var(--r-pill)] px-3.5 py-2 text-sm font-medium transition-colors duration-[var(--duration-fast)]',
                    isActive
                      ? 'bg-[var(--color-surface)] text-[var(--color-text-primary)] shadow-[var(--shadow-card)]'
                      : 'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {isAuthenticated && user !== null ? (
              <>
                <Link
                  to="/settings"
                  className="hidden items-center gap-2 rounded-[var(--r-pill)] px-2 py-1.5 text-sm font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-sunken)] sm:flex"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-8 place-items-center rounded-[var(--r-pill)] bg-[var(--color-text-primary)] text-xs font-semibold text-[var(--color-text-inverse)]"
                  >
                    {initialsOf(user.displayName)}
                  </span>
                  <span className="sr-only">Account settings for {user.displayName}</span>
                </Link>
                <Button variant="secondary" size="sm" onClick={() => void handleSignOut()}>
                  <SignOut aria-hidden="true" className="size-4" />
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Link
                  to="/signin"
                  className="rounded-[var(--r-pill)] px-3.5 py-2 text-sm font-medium text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]"
                >
                  Sign in
                </Link>
                <Button asChild size="sm">
                  <Link to="/signup">Create account</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 pb-[calc(var(--tabbar-height)+var(--space-4))] md:pb-0">
        <Suspense fallback={<PageFallback />}>
          <ScreenTransition routeKey={location.pathname}>
            <Outlet />
          </ScreenTransition>
        </Suspense>
      </main>

      <footer className="hidden border-t border-[var(--color-hairline)] px-6 py-8 md:block">
        <div className="mx-auto flex w-full max-w-[var(--layout-max)] flex-col gap-2 text-xs text-[var(--color-text-tertiary)] sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Global Group Of The People. A demonstration build.</p>
          <p>GGP balances and dividends shown here are illustrative.</p>
        </div>
      </footer>

      <nav
        aria-label="Tab bar"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--color-hairline)] bg-[color-mix(in_srgb,var(--color-surface)_92%,transparent)] backdrop-blur-xl md:hidden"
      >
        <ul className="mx-auto flex w-full max-w-md items-stretch justify-between px-2 safe-bottom">
          {tabs.map((item) => (
            <li key={item.to} className="flex-1">
              <NavLink
                to={item.to}
                end={item.to === '/'}
                {...prefetchProps(item.to)}
                className={({ isActive }) =>
                  cn(
                    'flex flex-col items-center gap-1 rounded-[var(--r-sheet)] px-2 py-2 text-[11px] font-medium',
                    isActive ? 'text-[var(--color-accent)]' : 'text-[var(--color-text-secondary)]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon aria-hidden="true" className="size-5" weight={isActive ? 'fill' : 'regular'} />
                    {item.label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
};
