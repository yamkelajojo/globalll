import { z } from 'zod';

export const FIAT_CODES = [
  'USD',
  'EUR',
  'GBP',
  'ZAR',
  'BRL',
  'INR',
  'SGD',
  'AED',
  'NOK',
  'PHP',
] as const;

export const fiatCodeSchema = z.enum(FIAT_CODES);

export const emailSchema = z
  .string()
  .min(1, 'Enter your email address.')
  .max(254, 'Email address is too long.')
  .email('Enter a valid email address.');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters.')
  .max(72, 'Password must be 72 characters or fewer.');

export const displayNameSchema = z
  .string()
  .trim()
  .min(2, 'Enter your name.')
  .max(80, 'Name must be 80 characters or fewer.');

export const countrySchema = z
  .string()
  .trim()
  .length(2, 'Choose a country.')
  .regex(/^[A-Z]{2}$/, 'Choose a country.');

export const signInSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Enter your password.'),
});

export const signUpSchema = z
  .object({
    firstName: z.string().trim().min(1, 'Enter your first name.').max(60),
    lastName: z.string().trim().min(1, 'Enter your last name.').max(60),
    email: emailSchema,
    country: countrySchema,
    preferredFiat: fiatCodeSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Confirm your password.'),
    acceptTerms: z.literal(true, { message: 'Accept the member agreement to continue.' }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const transferSchema = z.object({
  recipient: z.string().trim().min(1, 'Enter a recipient email or name.'),
  amountGgp: z
    .string()
    .min(1, 'Enter an amount.')
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount with up to 2 decimals.'),
  note: z.string().trim().max(140, 'Note must be 140 characters or fewer.').optional(),
});

export const topupSchema = z.object({
  amountGgp: z
    .string()
    .min(1, 'Enter an amount.')
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount with up to 2 decimals.'),
});

export const convertSchema = z.object({
  amountGgp: z
    .string()
    .min(1, 'Enter an amount.')
    .regex(/^\d+(\.\d{1,2})?$/, 'Enter an amount with up to 2 decimals.'),
  direction: z.enum(['ggp_to_fiat', 'fiat_to_ggp']),
});

export const profileSchema = z.object({
  displayName: displayNameSchema,
  country: countrySchema,
  preferredFiat: fiatCodeSchema,
  locale: z.string().trim().min(2).max(16),
});

export type SignInValues = z.infer<typeof signInSchema>;
export type SignUpValues = z.infer<typeof signUpSchema>;
export type TransferValues = z.infer<typeof transferSchema>;
export type TopupValues = z.infer<typeof topupSchema>;
export type ConvertValues = z.infer<typeof convertSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;

export const parseGgpAmountToCents = (input: string): number => {
  const normalized = input.trim().replace(/,/g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    return Number.NaN;
  }
  const [whole, fraction = ''] = normalized.split('.');
  const cents = Number.parseInt(whole ?? '0', 10) * 100 + Number.parseInt(fraction.padEnd(2, '0'), 10);
  return Number.isSafeInteger(cents) ? cents : Number.NaN;
};
