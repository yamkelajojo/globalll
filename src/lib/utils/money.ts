import type { FiatCode, GgpCents } from '@/db/schema';

const GGP_SUFFIX = 'GGP';

const fiatFormatterCache = new Map<string, Intl.NumberFormat>();

const FIAT_LOCALES: Readonly<Record<FiatCode, string>> = {
  USD: 'en-US',
  EUR: 'en-IE',
  GBP: 'en-GB',
  ZAR: 'en-ZA',
  BRL: 'pt-BR',
  INR: 'en-IN',
  SGD: 'en-SG',
  AED: 'en-AE',
  NOK: 'nb-NO',
  PHP: 'en-PH',
};

const assertFiniteCents = (cents: GgpCents): void => {
  if (!Number.isFinite(cents)) {
    throw new TypeError(`Amount must be a finite number of minor units, received ${String(cents)}`);
  }
};

const groupInteger = (abs: number): string =>
  Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ',');

const padMinor = (abs: number): string => String(abs % 100).padStart(2, '0');

export interface FormatGgpOptions {
  withSymbol?: boolean;
}

export const formatGGP = (cents: GgpCents, options: FormatGgpOptions = {}): string => {
  assertFiniteCents(cents);
  const { withSymbol = true } = options;
  const abs = Math.abs(Math.round(cents));
  const sign = cents < 0 ? '-' : '';
  const amount = `${sign}${groupInteger(abs)}.${padMinor(abs)}`;
  return withSymbol ? `${amount} ${GGP_SUFFIX}` : amount;
};

export const formatFiat = (ggpCents: GgpCents, code: FiatCode, locale?: string): string => {
  assertFiniteCents(ggpCents);
  const resolvedLocale = locale ?? FIAT_LOCALES[code];
  if (resolvedLocale === undefined) {
    throw new TypeError(`Unsupported fiat code: ${String(code)}`);
  }
  const cacheKey = `${code}:${resolvedLocale}`;
  let formatter = fiatFormatterCache.get(cacheKey);
  if (formatter === undefined) {
    formatter = new Intl.NumberFormat(resolvedLocale, {
      style: 'currency',
      currency: code,
      currencyDisplay: 'symbol',
    });
    fiatFormatterCache.set(cacheKey, formatter);
  }
  return formatter.format(ggpCents / 100);
};

const compactUnits = [
  { threshold: 1_000_000_000, divisor: 1_000_000_000, suffix: 'B' },
  { threshold: 1_000_000, divisor: 1_000_000, suffix: 'M' },
  { threshold: 1_000, divisor: 1_000, suffix: 'K' },
] as const;

export const formatGgpCompact = (cents: GgpCents): string => {
  assertFiniteCents(cents);
  const whole = Math.abs(cents) / 100;
  const sign = cents < 0 ? '-' : '';
  for (const unit of compactUnits) {
    if (whole >= unit.threshold) {
      const scaled = Math.round((whole / unit.divisor) * 10) / 10;
      return `${sign}${scaled.toFixed(1)}${unit.suffix} ${GGP_SUFFIX}`;
    }
  }
  return formatGGP(cents);
};

export const GGP_TO_MAJOR_UNIT = 100;
