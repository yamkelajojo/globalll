import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthStore, waitForAuthHydration } from '@/app/stores/authStore';
import { SkeletonPulse } from '@/motion/SkeletonPulse';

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
      <div className="mx-auto flex w-full max-w-[var(--layout-max)] flex-col gap-3 px-4 py-16">
        <SkeletonPulse className="h-6 w-40 rounded-[var(--r-pill)]" label="Checking your session" />
        <SkeletonPulse className="h-40 w-full rounded-[var(--r-card)]" />
      </div>
    );
  }

  return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
};
