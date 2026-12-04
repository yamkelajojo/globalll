import type { ReactNode } from 'react';
import { motion, scale, translate } from '@/design/motion';
import { cn } from '@/lib/utils/cn';
import { useReducedMotion } from './useReducedMotion';

export interface EnterTransitionProps {
  children: ReactNode;
  lift?: number;
  /** Starting scale for the entrance; defaults to the token value. */
  fromScale?: number;
  delay?: number;
  className?: string;
  as?: 'div' | 'section';
}

/**
 * Moves content into place when it mounts: a short lift and a settle from a
 * slightly smaller scale, driven entirely by a CSS keyframe animation so there
 * is no render pass (and no state) just to start a transition.
 *
 * Under reduced motion the animation is dropped; content is simply present.
 */
export const EnterTransition = ({
  children,
  lift = translate.enterLift,
  fromScale = scale.enterFrom,
  delay = 0,
  className,
  as = 'div',
}: EnterTransitionProps) => {
  const reduced = useReducedMotion();
  const Component = as;

  return (
    <Component
      data-motion={reduced ? 'reduced' : 'motion'}
      className={cn('motion-enter', className)}
      style={{
        ['--enter-duration' as string]: `${motion.enter.durationMs}ms`,
        ['--enter-easing' as string]: motion.enter.easing,
        ['--enter-lift' as string]: `${lift}px`,
        ['--enter-delay' as string]: `${delay}ms`,
        ['--enter-scale' as string]: String(fromScale),
      }}
    >
      {children}
    </Component>
  );
};
