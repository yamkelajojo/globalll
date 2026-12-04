import { Eye, EyeSlash } from '@phosphor-icons/react';
import { useId, useState, type ComponentPropsWithoutRef, type Ref } from 'react';
import { cn } from '@/lib/utils/cn';

export interface TextFieldProps extends Omit<ComponentPropsWithoutRef<'input'>, 'ref' | 'id'> {
  label: string;
  name?: string;
  hint?: string;
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

export const TextField = ({ label, name, hint, error, type = 'text', className, ref, ...rest }: TextFieldProps) => {
  const generatedId = useId();
  const inputId = `${name ?? 'field'}-${generatedId}`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';
  const describedBy = [error !== undefined ? errorId : null, hint !== undefined ? hintId : null]
    .filter((value): value is string => value !== null)
    .join(' ');

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-sm font-medium text-[var(--color-text-secondary)]">
        {label}
      </label>
      <div className="relative">
        <input
          {...rest}
          ref={ref}
          id={inputId}
          name={name}
          type={isPassword && revealed ? 'text' : type}
          aria-invalid={error !== undefined}
          aria-describedby={describedBy.length > 0 ? describedBy : undefined}
          className={cn(
            'h-12 w-full rounded-[var(--r-control)] border bg-[var(--color-surface)] px-4 text-base text-[var(--color-text-primary)] placeholder:text-[var(--color-text-placeholder)] transition-colors duration-[var(--duration-fast)]',
            'border-[var(--color-border)] focus:border-[var(--color-accent)] focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]',
            error !== undefined && 'border-[var(--color-error)]',
            isPassword && 'pr-12',
            className,
          )}
        />
        {isPassword ? (
          <button
            type="button"
            onClick={() => {
              setRevealed((current) => !current);
            }}
            aria-label={revealed ? 'Hide password' : 'Show password'}
            aria-pressed={revealed}
            className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-[var(--r-pill)] text-[var(--color-text-secondary)] hover:bg-[var(--color-neutral-chip)]"
          >
            {revealed ? (
              <EyeSlash aria-hidden="true" className="size-4" />
            ) : (
              <Eye aria-hidden="true" className="size-4" />
            )}
          </button>
        ) : null}
      </div>
      {hint !== undefined ? (
        <p id={hintId} className="text-xs text-[var(--color-text-secondary)]">
          {hint}
        </p>
      ) : null}
      {error !== undefined ? (
        <p id={errorId} role="alert" className="flex items-start gap-1 text-xs text-[var(--color-error)]">
          <span aria-hidden="true">⚠</span>
          {error}
        </p>
      ) : null}
    </div>
  );
};

export interface SelectFieldProps extends Omit<ComponentPropsWithoutRef<'select'>, 'ref' | 'id'> {
  label: string;
  name?: string;
  options: readonly { value: string; label: string }[];
  hint?: string;
  error?: string;
  ref?: Ref<HTMLSelectElement>;
}

export const SelectField = ({
  label,
  name,
  options,
  hint,
  error,
  className,
  ref,
  ...rest
}: SelectFieldProps) => {
  const generatedId = useId();
  const selectId = `${name ?? 'field'}-${generatedId}`;
  const hintId = `${selectId}-hint`;
  const errorId = `${selectId}-error`;
  const describedBy = [error !== undefined ? errorId : null, hint !== undefined ? hintId : null]
    .filter((value): value is string => value !== null)
    .join(' ');

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={selectId} className="text-sm font-medium text-[var(--color-text-secondary)]">
        {label}
      </label>
      <select
        {...rest}
        ref={ref}
        id={selectId}
        name={name}
        aria-invalid={error !== undefined}
        aria-describedby={describedBy.length > 0 ? describedBy : undefined}
        className={cn(
          'h-12 w-full appearance-none rounded-[var(--r-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-4 text-base text-[var(--color-text-primary)]',
          'bg-[image:var(--chevron)] bg-[length:16px] bg-[right_16px_center] bg-no-repeat focus:border-[var(--color-accent)] focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[var(--color-focus)]',
          error !== undefined && 'border-[var(--color-error)]',
          className,
        )}
        style={{
          ['--chevron' as string]:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%236e6e73' stroke-width='1.5'><path d='M4 6.5 8 10.5 12 6.5'/></svg>\")",
        }}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint !== undefined ? (
        <p id={hintId} className="text-xs text-[var(--color-text-secondary)]">
          {hint}
        </p>
      ) : null}
      {error !== undefined ? (
        <p id={errorId} role="alert" className="text-xs text-[var(--color-error)]">
          {error}
        </p>
      ) : null}
    </div>
  );
};
