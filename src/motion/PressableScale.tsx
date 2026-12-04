import { useState, type ReactNode } from 'react';
import { motion, scale } from '@/design/motion';
import { cn } from '@/lib/utils/cn';
import { useReducedMotion } from './useReducedMotion';

export interface PressableScaleProps {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
  forceReducedMotion?: boolean;
  'aria-label'?: string;
}

export const PressableScale = ({
  children,
  onClick,
  disabled = false,
  className,
  forceReducedMotion = false,
  'aria-label': ariaLabel,
}: PressableScaleProps) => {
  const prefersReduced = useReducedMotion();
  const reduced = prefersReduced || forceReducedMotion;
  const [pressed, setPressed] = useState(false);

  return (
    <button
      type="button"
      aria-label={ariaLabel}
      disabled={disabled}
      data-pressed={pressed}
      data-motion={reduced ? 'reduced' : 'motion'}
      className={cn('motion-pressable', className)}
      style={{
        ['--press-scale' as string]: reduced ? '1' : String(scale.press),
        ['--press-duration' as string]: `${motion.press.durationMs}ms`,
        ['--press-easing' as string]: motion.press.easing,
      }}
      onPointerDown={() => {
        setPressed(true);
      }}
      onPointerUp={() => {
        setPressed(false);
      }}
      onPointerLeave={() => {
        setPressed(false);
      }}
      onPointerCancel={() => {
        setPressed(false);
      }}
      onClick={onClick}
    >
      {children}
    </button>
  );
};
