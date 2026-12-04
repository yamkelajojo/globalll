import type { ReactNode } from 'react';
import { motion } from '@/design/motion';
import { cn } from '@/lib/utils/cn';
import { useReducedMotion } from './useReducedMotion';

/**
 * Fades a route's content in whenever the route key changes. Used once, in the
 * shell, so screen-to-screen navigation (including login -> home) cross-fades
 * without every page opting in.
 *
 * The transition animates opacity only: page-level content swaps are frequent,
 * so they stay cheap and never move layout under the reader.
 */
export interface ScreenTransitionProps {
  children: ReactNode;
  /** Changing this value restarts the fade, e.g. `location.pathname`. */
  routeKey: string;
  className?: string;
}

export const ScreenTransition = ({ children, routeKey, className }: ScreenTransitionProps) => {
  const reduced = useReducedMotion();

  return (
    <div
      key={routeKey}
      data-testid="screen-transition"
      data-route-key={routeKey}
      data-motion={reduced ? 'reduced' : 'motion'}
      className={cn('motion-screen', className)}
      style={{
        ['--screen-duration' as string]: `${motion.stage.durationMs}ms`,
        ['--screen-easing' as string]: motion.stage.easing,
      }}
    >
      {children}
    </div>
  );
};
