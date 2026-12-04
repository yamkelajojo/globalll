import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useReducedMotion } from '../useReducedMotion';

type Listener = (event: MediaQueryListEvent) => void;

let isReduced = false;
let listeners: Set<Listener> = new Set();

const installMatchMedia = (initial: boolean) => {
  isReduced = initial;
  listeners = new Set();
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      get matches() {
        return query.includes('prefers-reduced-motion') ? isReduced : false;
      },
      media: query,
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
    })),
  });
};

describe('useReducedMotion', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    installMatchMedia(false);
  });

  it('returns true when the visitor opts out of motion', () => {
    installMatchMedia(true);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(true);
  });

  it('returns false when motion is allowed', () => {
    installMatchMedia(false);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });

  it('reacts to an operating-system change without a reload', () => {
    installMatchMedia(false);
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
    act(() => {
      isReduced = true;
      for (const listener of listeners) {
        listener({ matches: true, media: 'prefers-reduced-motion' } as MediaQueryListEvent);
      }
    });
    expect(result.current).toBe(true);
  });

  it('fails safe to no-motion preference when matchMedia is unavailable', () => {
    Object.defineProperty(window, 'matchMedia', { writable: true, configurable: true, value: undefined });
    const { result } = renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });
});
