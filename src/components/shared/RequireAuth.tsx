import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthStore, waitForAuthHydration } from '@/app/stores/authStore';

export const RequireAuth = () => {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const session = useAuthStore((state) => state.session);
  const location = useLocation();
  const [hydrated, setHydrated] = useState(() => useAuthStore.persist.hasHydrated());

  useEffect(() => {
    let active = true;
    void waitForAuthHydration().then(() => {
      if (active) {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  if (status === 'authenticated' && user !== null && session !== null) {
    return <Outlet />;
  }

  if (!hydrated || status === 'idle' || status === 'pending') {
    return (
      <div role="status" className="mx-auto flex w-full max-w-[var(--layout-max)] flex-col gap-3 px-4 py-16">
        <span className="sr-only">Checking your session</span>
        <div className="h-6 w-40 animate-pulse rounded-[var(--r-pill)] bg-[var(--color-surface-sunken)]" />
        <div className="h-40 w-full animate-pulse rounded-[var(--r-card)] bg-[var(--color-surface-sunken)]" />
      </div>
    );
  }

  return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
};
