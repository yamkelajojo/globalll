import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMediaQuery, usePrefersReducedMotion } from '../useMediaQuery';

type Listener = (event: MediaQueryListEvent) => void;

const mockMatchMedia = (initial: boolean) => {
  const listeners = new Set<Listener>();
  const mediaQueryList = {
    matches: initial,
    media: '',
    onchange: null,
    addEventListener: (_: string, listener: Listener) => {
      listeners.add(listener);
    },
    removeEventListener: (_: string, listener: Listener) => {
      listeners.delete(listener);
    },
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  };
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({ ...mediaQueryList, media: query })),
  });
  return {
    emit: (matches: boolean) => {
      mediaQueryList.matches = matches;
      for (const listener of listeners) {
        listener({ matches, media: '' } as MediaQueryListEvent);
      }
    },
  };
};

describe('useMediaQuery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports the current match', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    expect(result.current).toBe(true);
  });

  it('updates when the query changes', () => {
    const controller = mockMatchMedia(false);
    const { result } = renderHook(() => useMediaQuery('(min-width: 768px)'));
    expect(result.current).toBe(false);
    act(() => {
      controller.emit(true);
    });
    expect(result.current).toBe(true);
  });
});

describe('usePrefersReducedMotion', () => {
  it('returns false when motion is allowed', () => {
    mockMatchMedia(false);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
  });

  it('returns true when the user opts out of motion', () => {
    mockMatchMedia(true);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(true);
  });
});
