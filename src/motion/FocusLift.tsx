import { useState, type ReactNode } from 'react';
import { motion, scale, translate } from '@/design/motion';
import { cn } from '@/lib/utils/cn';
import { useReducedMotion } from './useReducedMotion';

export interface FocusLiftProps {
  children: ReactNode;
  className?: string;
}

export const FocusLift = ({ children, className }: FocusLiftProps) => {
  const reduced = useReducedMotion();
  const [focused, setFocused] = useState(false);

  return (
    <div
      data-focus-lift=""
      data-focused={focused}
      data-motion={reduced ? 'reduced' : 'motion'}
      className={cn('motion-focus-lift', className)}
      style={{
        ['--focus-duration' as string]: `${motion.state.durationMs}ms`,
        ['--focus-easing' as string]: motion.state.easing,
        ['--focus-scale' as string]: reduced ? '1' : String(scale.focusTo),
        ['--focus-lift' as string]: reduced ? '0px' : `${translate.focusLift}px`,
      }}
      onFocusCapture={() => {
        setFocused(true);
      }}
      onBlurCapture={() => {
        setFocused(false);
      }}
    >
      {children}
    </div>
  );
};
