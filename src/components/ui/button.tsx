import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ComponentPropsWithoutRef, ReactNode, Ref } from 'react';
import { cn } from '@/lib/utils/cn';

const buttonStyles = cva(
  'inline-flex items-center justify-center gap-2 rounded-[var(--r-pill)] font-medium whitespace-nowrap transition-colors duration-[var(--duration-base)] ease-[var(--ease-standard)] disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--color-accent)] text-[var(--color-text-inverse)] hover:bg-[var(--color-accent-hover)] active:bg-[var(--color-accent-active)]',
        secondary:
          'bg-[var(--color-surface)] text-[var(--color-text-primary)] border border-[var(--color-border)] hover:bg-[var(--color-surface-sunken)]',
        ghost:
          'bg-transparent text-[var(--color-text-primary)] hover:bg-[var(--color-neutral-chip)]',
        quiet: 'bg-[var(--color-accent-soft)] text-[var(--color-accent)] hover:bg-[var(--color-accent-soft)]',
        danger:
          'bg-transparent text-[var(--color-error)] border border-[var(--color-error-soft)] hover:bg-[var(--color-error-soft)]',
      },
      size: {
        sm: 'h-9 px-3 text-sm',
        md: 'h-11 px-5 text-base',
        lg: 'h-12 px-6 text-lg',
        icon: 'h-10 w-10 px-0',
      },
      block: {
        true: 'w-full',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      block: false,
    },
  },
);

export interface ButtonProps
  extends Omit<ComponentPropsWithoutRef<'button'>, 'ref'>,
    VariantProps<typeof buttonStyles> {
  asChild?: boolean;
  isLoading?: boolean;
  ref?: Ref<HTMLButtonElement>;
  children?: ReactNode;
}

export const Button = ({
  className,
  variant,
  size,
  block,
  asChild = false,
  isLoading = false,
  disabled,
  type,
  children,
  ...rest
}: ButtonProps) => {
  const Component = asChild ? Slot : 'button';
  const isDisabled = disabled === true || isLoading;

  return (
    <Component
      className={cn(buttonStyles({ variant, size, block }), className)}
      type={asChild ? undefined : (type ?? 'button')}
      disabled={asChild ? undefined : isDisabled}
      aria-busy={isLoading ? true : undefined}
      aria-disabled={asChild && isDisabled ? true : undefined}
      {...rest}
    >
      {isLoading ? (
        <>
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-[var(--r-pill)] border-2 border-current border-t-transparent"
          />
          {children}
        </>
      ) : (
        children
      )}
    </Component>
  );
};
