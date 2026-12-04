import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router';
import { useAuthStore } from '@/app/stores/authStore';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { SelectField, TextField } from '@/components/ui/field';
import { FIAT_CODES, signUpSchema, type SignUpValues } from '@/lib/validation/schemas';

const COUNTRIES = [
  { value: 'ZA', label: 'South Africa' },
  { value: 'BR', label: 'Brazil' },
  { value: 'SG', label: 'Singapore' },
  { value: 'IN', label: 'India' },
  { value: 'AE', label: 'United Arab Emirates' },
  { value: 'IT', label: 'Italy' },
  { value: 'GH', label: 'Ghana' },
  { value: 'KE', label: 'Kenya' },
  { value: 'NO', label: 'Norway' },
  { value: 'PH', label: 'Philippines' },
];

const FIAT_OPTIONS = FIAT_CODES.map((code) => ({ value: code, label: code }));

export const SignUpPage = () => {
  const navigate = useNavigate();
  const signUp = useAuthStore((state) => state.signUp);
  const status = useAuthStore((state) => state.status);
  const error = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const user = useAuthStore((state) => state.user);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      country: 'ZA',
      preferredFiat: 'ZAR',
      password: '',
      confirmPassword: '',
      acceptTerms: false as unknown as true,
    },
    mode: 'onSubmit',
  });

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (user !== null && status === 'authenticated') {
      void navigate('/dashboard', { replace: true });
    }
  }, [navigate, status, user]);

  const onSubmit = handleSubmit(async (values) => {
    await signUp({
      email: values.email,
      password: values.password,
      firstName: values.firstName,
      lastName: values.lastName,
      country: values.country,
      preferredFiat: values.preferredFiat,
    });
  });

  const busy = isSubmitting || status === 'pending';
  const termsError = errors.acceptTerms?.message;

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 py-10 md:py-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl">Open your GGP account</h1>
        <p className="text-[var(--color-text-secondary)]">
          Join a member-owned group that funds heritage companies and shares their dividends.
        </p>
      </div>

      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="First name"
            autoComplete="given-name"
            {...register('firstName')}
            {...(errors.firstName?.message !== undefined ? { error: errors.firstName.message } : {})}
          />
          <TextField
            label="Last name"
            autoComplete="family-name"
            {...register('lastName')}
            {...(errors.lastName?.message !== undefined ? { error: errors.lastName.message } : {})}
          />
        </div>

        <TextField
          label="Email address"
          type="email"
          autoComplete="email"
          inputMode="email"
          {...register('email')}
          {...(errors.email?.message !== undefined ? { error: errors.email.message } : {})}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Country" options={COUNTRIES} {...register('country')} />
          <SelectField label="Preferred currency" options={FIAT_OPTIONS} {...register('preferredFiat')} />
        </div>

        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          {...register('password')}
          {...(errors.password?.message !== undefined ? { error: errors.password.message } : {})}
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          {...register('confirmPassword')}
          {...(errors.confirmPassword?.message !== undefined ? { error: errors.confirmPassword.message } : {})}
        />

        <div className="flex flex-col gap-1">
          <label htmlFor="acceptTerms" className="flex items-start gap-3 text-sm text-[var(--color-text-secondary)]">
            <input
              id="acceptTerms"
              type="checkbox"
              className="mt-0.5 size-4 rounded border-[var(--color-border)] accent-[var(--color-accent)]"
              {...register('acceptTerms')}
            />
            I accept the member agreement and understand that this is a demonstration build.
          </label>
          {termsError !== undefined ? (
            <p role="alert" className="text-xs text-[var(--color-error)]">
              {termsError}
            </p>
          ) : null}
        </div>

        {error !== null ? <Alert tone="error">{error}</Alert> : null}

        <Button type="submit" size="lg" block isLoading={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="text-sm text-[var(--color-text-secondary)]">
        Already a member?{' '}
        <Link to="/signin" className="font-medium">
          Sign in
        </Link>
      </p>
    </div>
  );
};
