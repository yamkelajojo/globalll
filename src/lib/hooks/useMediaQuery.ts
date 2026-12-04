import { useSyncExternalStore } from 'react';

const subscribeToQuery = (query: string, onStoreChange: () => void): (() => void) => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => {};
  }
  const mediaQueryList = window.matchMedia(query);
  mediaQueryList.addEventListener('change', onStoreChange);
  return () => {
    mediaQueryList.removeEventListener('change', onStoreChange);
  };
};

const readSnapshot = (query: string): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(query).matches;
};

const readServerSnapshot = (): boolean => false;

export const useMediaQuery = (query: string): boolean =>
  useSyncExternalStore(
    (onStoreChange) => subscribeToQuery(query, onStoreChange),
    () => readSnapshot(query),
    readServerSnapshot,
  );

export const usePrefersReducedMotion = (): boolean => useMediaQuery('(prefers-reduced-motion: reduce)');

export const useIsDesktop = (): boolean => useMediaQuery('(min-width: 1024px)');
