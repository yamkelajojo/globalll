import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowsLeftRight } from '@/components/ui/icons';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useWalletStore, type ConvertDirection } from '@/app/stores/walletStore';
import { exchangeRateService } from '@/features/content/services/exchangeRateService';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { SelectField, TextField } from '@/components/ui/field';
import { SheetSpring } from '@/motion/SheetSpring';
import { FIAT_CODES, convertSchema, parseGgpAmountToCents, topupSchema, transferSchema, type ConvertValues, type TopupValues, type TransferValues } from '@/lib/validation/schemas';
import { formatGGP } from '@/lib/utils/money';

const FIAT_OPTIONS = FIAT_CODES.map((code) => ({ value: code, label: code }));
const QUICK_TOPUPS = [50, 100, 250, 500] as const;

interface SheetShellProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const SendSheet = ({ open, onOpenChange }: SheetShellProps) => {
  const send = useWalletStore((state) => state.send);
  const error = useWalletStore((state) => state.error);
  const clearError = useWalletStore((state) => state.clearError);
  const status = useWalletStore((state) => state.status);
  const balance = useWalletStore((state) => state.wallet?.balanceGgpCents ?? 0);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TransferValues>({
    resolver: zodResolver(transferSchema),
    defaultValues: { recipient: '', amountGgp: '', note: '' },
  });

  useEffect(() => {
    if (open) {
      reset();
      clearError();
    }
  }, [clearError, open, reset]);

  const onSubmit = handleSubmit(async (values) => {
    const cents = parseGgpAmountToCents(values.amountGgp);
    const succeeded = await send({
      recipient: values.recipient,
      amountGgpCents: cents,
      ...(values.note !== undefined && values.note.length > 0 ? { note: values.note } : {}),
    });
    if (succeeded) {
      onOpenChange(false);
    }
  });

  return (
    <SheetSpring
      open={open}
      onOpenChange={onOpenChange}
      title="Send GGP"
      description={`Available to send: ${formatGGP(balance)}.`}
    >
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4">
        <TextField
          label="Recipient"
          placeholder="member@ggp.app"
          autoComplete="off"
          {...register('recipient')}
          {...(errors.recipient?.message !== undefined ? { error: errors.recipient.message } : {})}
        />
        <TextField
          label="Amount"
          inputMode="decimal"
          placeholder="0.00"
          hint="GGP, with up to 2 decimal places."
          {...register('amountGgp')}
          {...(errors.amountGgp?.message !== undefined ? { error: errors.amountGgp.message } : {})}
        />
        <TextField
          label="Note (optional)"
          placeholder="What is this for?"
          {...register('note')}
          {...(errors.note?.message !== undefined ? { error: errors.note.message } : {})}
        />
        {error !== null ? <Alert tone="error">{error}</Alert> : null}
        <Button type="submit" size="lg" block isLoading={status === 'mutating'}>
          Send GGP
        </Button>
      </form>
    </SheetSpring>
  );
};

export const TopUpSheet = ({ open, onOpenChange }: SheetShellProps) => {
  const topUp = useWalletStore((state) => state.topUp);
  const error = useWalletStore((state) => state.error);
  const clearError = useWalletStore((state) => state.clearError);
  const status = useWalletStore((state) => state.status);
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<TopupValues>({
    resolver: zodResolver(topupSchema),
    defaultValues: { amountGgp: '' },
  });

  useEffect(() => {
    if (open) {
      reset();
      clearError();
    }
  }, [clearError, open, reset]);

  const onSubmit = handleSubmit(async (values) => {
    const cents = parseGgpAmountToCents(values.amountGgp);
    const succeeded = await topUp(cents);
    if (succeeded) {
      onOpenChange(false);
    }
  });

  return (
    <SheetSpring
      open={open}
      onOpenChange={onOpenChange}
      title="Top up your wallet"
      description="Funds are simulated from your linked bank account."
    >
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {QUICK_TOPUPS.map((amount) => (
            <Button
              key={amount}
              variant="secondary"
              size="sm"
              onClick={() => {
                setValue('amountGgp', String(amount), { shouldValidate: true });
              }}
            >
              {amount} GGP
            </Button>
          ))}
        </div>
        <TextField
          label="Amount"
          inputMode="decimal"
          placeholder="0.00"
          hint="GGP, with up to 2 decimal places."
          {...register('amountGgp')}
          {...(errors.amountGgp?.message !== undefined ? { error: errors.amountGgp.message } : {})}
        />
        {error !== null ? <Alert tone="error">{error}</Alert> : null}
        <Button type="submit" size="lg" block isLoading={status === 'mutating'}>
          Add funds
        </Button>
      </form>
    </SheetSpring>
  );
};

export const ConvertSheet = ({ open, onOpenChange }: SheetShellProps) => {
  const convert = useWalletStore((state) => state.convert);
  const error = useWalletStore((state) => state.error);
  const clearError = useWalletStore((state) => state.clearError);
  const status = useWalletStore((state) => state.status);
  const preferredFiat = useWalletStore((state) => state.wallet?.userId) ?? '';
  const [quote, setQuote] = useState<'ZAR'>('ZAR');
  const [rate, setRate] = useState<number | null>(null);
  const [direction, setDirection] = useState<ConvertDirection>('ggp_to_fiat');

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ConvertValues>({
    resolver: zodResolver(convertSchema),
    defaultValues: { amountGgp: '', direction: 'ggp_to_fiat' },
  });

  useEffect(() => {
    if (!open) {
      return;
    }
    reset({ amountGgp: '', direction });
    clearError();
  }, [clearError, direction, open, reset]);

  useEffect(() => {
    let active = true;
    void exchangeRateService.getRate(quote).then((result) => {
      if (active) {
        setRate(result?.rate ?? null);
      }
    });
    return () => {
      active = false;
    };
  }, [quote, preferredFiat]);

  const onSubmit = handleSubmit(async (values) => {
    const cents = parseGgpAmountToCents(values.amountGgp);
    const succeeded = await convert(cents, quote, direction);
    if (succeeded) {
      onOpenChange(false);
    }
  });

  return (
    <SheetSpring
      open={open}
      onOpenChange={onOpenChange}
      title="Convert currency"
      description="Rates are indicative and applied at the moment of conversion."
    >
      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4">
        <div role="group" aria-label="Conversion direction" className="flex gap-2">
          <Button
            variant={direction === 'ggp_to_fiat' ? 'primary' : 'secondary'}
            size="sm"
            aria-pressed={direction === 'ggp_to_fiat'}
            onClick={() => {
              setDirection('ggp_to_fiat');
            }}
          >
            Sell GGP
          </Button>
          <Button
            variant={direction === 'fiat_to_ggp' ? 'primary' : 'secondary'}
            size="sm"
            aria-pressed={direction === 'fiat_to_ggp'}
            onClick={() => {
              setDirection('fiat_to_ggp');
            }}
          >
            Buy GGP
          </Button>
        </div>

        <TextField
          label="Amount"
          inputMode="decimal"
          placeholder="0.00"
          hint={direction === 'ggp_to_fiat' ? 'GGP to convert.' : `${quote} minor units to convert.`}
          {...register('amountGgp')}
          {...(errors.amountGgp?.message !== undefined ? { error: errors.amountGgp.message } : {})}
        />

        <SelectField
          label="Currency"
          options={FIAT_OPTIONS}
          value={quote}
          onChange={(event) => {
            setQuote(event.target.value as 'ZAR');
          }}
        />

        <p className="flex items-center gap-2 rounded-[var(--r-control)] bg-[var(--color-surface-sunken)] px-4 py-3 text-sm text-[var(--color-text-secondary)]">
          <ArrowsLeftRight aria-hidden="true" className="size-4" />
          {rate === null ? 'Loading rate…' : `1 GGP = ${rate.toFixed(3)} ${quote}`}
        </p>

        {error !== null ? <Alert tone="error">{error}</Alert> : null}
        <Button type="submit" size="lg" block isLoading={status === 'mutating'}>
          Convert
        </Button>
      </form>
    </SheetSpring>
  );
};
