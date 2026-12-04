import type { ReactNode } from 'react';
import { motion, staggerDelay } from '@/design/motion';
import { cn } from '@/lib/utils/cn';
import { useReducedMotion } from './useReducedMotion';

export interface StaggeredListProps<T> {
  items: readonly T[];
  renderItem: (item: T, index: number) => ReactNode;
  keyOf?: (item: T, index: number) => string;
  className?: string;
  itemClassName?: string;
  ariaLabel?: string;
}

export const StaggeredList = <T,>({
  items,
  renderItem,
  keyOf,
  className,
  itemClassName,
  ariaLabel,
}: StaggeredListProps<T>) => {
  const reduced = useReducedMotion();

  return (
    <ul aria-label={ariaLabel} className={cn('motion-stagger', className)}>
      {items.map((item, index) => (
        <li
          key={keyOf === undefined ? index : keyOf(item, index)}
          data-staggered="true"
          data-motion={reduced ? 'reduced' : 'motion'}
          className={cn('motion-stagger__item', itemClassName)}
          style={{
            ['--stagger-delay' as string]: reduced ? '0ms' : `${staggerDelay(index)}ms`,
            ['--stagger-duration' as string]: `${motion.enter.durationMs}ms`,
            ['--stagger-easing' as string]: motion.enter.easing,
          }}
        >
          {renderItem(item, index)}
        </li>
      ))}
    </ul>
  );
};
