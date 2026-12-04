import { describe, expect, it } from 'vitest';
import { prefetchProps, prefetchRoute, prefetchableRoutes } from '../usePrefetchRoutes';

describe('prefetchRoute', () => {
  it('lists every navigable app route', () => {
    expect(prefetchableRoutes()).toEqual([
      '/',
      '/about',
      '/signin',
      '/signup',
      '/dashboard',
      '/wallet',
      '/settings',
    ]);
  });

  it('ignores unknown routes', () => {
    expect(() => {
      prefetchRoute('/does-not-exist');
    }).not.toThrow();
  });

  it('loads a known route without throwing', () => {
    expect(() => {
      prefetchRoute('/about');
    }).not.toThrow();
  });

  it('exposes pointer and focus handlers', () => {
    const handlers = prefetchProps('/wallet');
    expect(typeof handlers.onPointerEnter).toBe('function');
    expect(() => {
      handlers.onFocus();
    }).not.toThrow();
  });
});
