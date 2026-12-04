import { opacity } from '@/design/motion';
import { cn } from '@/lib/utils/cn';
import { useReducedMotion } from './useReducedMotion';

export interface SkeletonPulseProps {
  className?: string;
  label?: string;
}

export const SkeletonPulse = ({ className, label }: SkeletonPulseProps) => {
  const reduced = useReducedMotion();

  return (
    <>
      <div
        aria-hidden="true"
        data-motion={reduced ? 'reduced' : 'motion'}
        className={cn('motion-skeleton', className)}
        style={{ ['--skeleton-min-opacity' as string]: String(opacity.skeleton) }}
      />
      {label !== undefined ? (
        <span role="status" className="sr-only">
          {label}
        </span>
      ) : null}
    </>
  );
};
