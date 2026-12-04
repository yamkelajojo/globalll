import * as RadixSwitch from '@radix-ui/react-switch';
import { cn } from '@/lib/utils/cn';

export interface SwitchProps {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}

export const Switch = ({ id, label, description, checked, onCheckedChange, disabled }: SwitchProps) => (
  <div className="flex items-start justify-between gap-4 py-3">
    <div className="flex flex-col gap-0.5">
      <label htmlFor={id} className="text-sm font-medium text-[var(--color-text-primary)]">
        {label}
      </label>
      {description !== undefined ? (
        <p className="text-xs text-[var(--color-text-secondary)]">{description}</p>
      ) : null}
    </div>
    <RadixSwitch.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      className={cn(
        'relative h-6 w-11 shrink-0 rounded-[var(--r-pill)] border border-transparent transition-colors duration-[var(--duration-base)]',
        'data-[state=checked]:bg-[var(--color-accent)] data-[state=unchecked]:bg-[var(--color-border-strong)]',
        'disabled:opacity-50',
      )}
    >
      <RadixSwitch.Thumb className="block size-5 translate-x-0.5 rounded-[var(--r-pill)] bg-[var(--color-surface)] shadow-[var(--shadow-card)] transition-transform duration-[var(--duration-base)] data-[state=checked]:translate-x-[22px]" />
    </RadixSwitch.Root>
  </div>
);
