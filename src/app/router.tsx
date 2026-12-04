import { lazy, type ComponentType } from 'react';
import { createBrowserRouter, type RouteObject } from 'react-router';
import { AppShell } from '@/components/shared/AppShell';
import { RequireAuth } from '@/components/shared/RequireAuth';
import { RouteErrorBoundary } from '@/components/shared/RouteErrorBoundary';

const HomePage = lazy(async () => ({ default: (await import('@/features/home/HomePage')).HomePage }));
const AboutPage = lazy(async () => ({ default: (await import('@/features/about/AboutPage')).AboutPage }));
const SignInPage = lazy(async () => ({ default: (await import('@/features/auth/SignInPage')).SignInPage }));
const SignUpPage = lazy(async () => ({ default: (await import('@/features/auth/SignUpPage')).SignUpPage }));
const DashboardPage = lazy(async () => ({
  default: (await import('@/features/dashboard/DashboardPage')).DashboardPage,
}));
const WalletPage = lazy(async () => ({ default: (await import('@/features/wallet/WalletPage')).WalletPage }));
const SettingsPage = lazy(async () => ({
  default: (await import('@/features/settings/SettingsPage')).SettingsPage,
}));
const NotFoundPage = lazy(async () => ({
  default: (await import('@/features/not-found/NotFoundPage')).NotFoundPage,
}));

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    errorElement: <RouteErrorBoundary />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'about', element: <AboutPage /> },
      { path: 'signin', element: <SignInPage /> },
      { path: 'signup', element: <SignUpPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: 'dashboard', element: <DashboardPage /> },
          { path: 'wallet', element: <WalletPage /> },
          { path: 'settings', element: <SettingsPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];

export const createAppRouter = (): ReturnType<typeof createBrowserRouter> =>
  createBrowserRouter(routes);

export type PageComponent = ComponentType;
