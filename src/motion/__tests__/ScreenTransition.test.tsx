import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { Outlet, useLocation } from 'react-router';
import { ScreenTransition } from '../ScreenTransition';

const installReducedMotion = (reduced: boolean) => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion') ? reduced : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

const Shell = () => {
  const location = useLocation();
  return (
    <ScreenTransition routeKey={location.pathname}>
      <Outlet />
    </ScreenTransition>
  );
};

const renderAt = (initialPath: string) => {
  const router = createMemoryRouter(
    [
      {
        element: <Shell />,
        children: [
          { index: true, element: <p>home screen</p> },
          { path: 'wallet', element: <p>wallet screen</p> },
        ],
      },
    ],
    { initialEntries: [initialPath] },
  );
  return render(<RouterProvider router={router} />);
};

afterEach(() => {
  installReducedMotion(false);
});

describe('ScreenTransition', () => {
  it('renders the active route content', () => {
    renderAt('/');
    expect(screen.getByText('home screen')).toBeInTheDocument();
  });

  it('exposes the current route key so a route change can restart the fade', () => {
    renderAt('/wallet');
    expect(screen.getByTestId('screen-transition')).toHaveAttribute('data-route-key', '/wallet');
  });

  it('announces that it is a motion surface when motion is allowed', () => {
    renderAt('/');
    expect(screen.getByTestId('screen-transition')).toHaveAttribute('data-motion', 'motion');
  });

  it('drops the transition when reduced motion is requested', () => {
    installReducedMotion(true);
    renderAt('/');
    const region = screen.getByTestId('screen-transition');
    expect(region).toHaveAttribute('data-motion', 'reduced');
  });

  it('reduced-motion snapshot is identical with the animation dropped', () => {
    installReducedMotion(true);
    renderAt('/');
    expect(screen.getByTestId('screen-transition').outerHTML).toMatchSnapshot();
  });

  it('keeps the content reachable for focus and screen readers', () => {
    renderAt('/');
    const region = screen.getByTestId('screen-transition');
    expect(region).not.toHaveAttribute('aria-hidden');
    expect(region).not.toHaveAttribute('inert');
  });
});
