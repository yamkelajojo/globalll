import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuthStore } from '@/app/stores/authStore';
import { Alert } from '@/components/ui/feedback';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/field';
import { signInSchema, type SignInValues } from '@/lib/validation/schemas';

interface SignInLocationState {
  from?: string;
}

const DEMO_EMAIL = 'demo@ggp.app';
const DEMO_PASSWORD = 'demo1234';

export const SignInPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as SignInLocationState | null;
  const redirectTo = state?.from ?? '/dashboard';

  const signIn = useAuthStore((authState) => authState.signIn);
  const status = useAuthStore((authState) => authState.status);
  const error = useAuthStore((authState) => authState.error);
  const clearError = useAuthStore((authState) => authState.clearError);
  const user = useAuthStore((authState) => authState.user);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
    mode: 'onSubmit',
  });

  useEffect(() => {
    clearError();
  }, [clearError]);

  useEffect(() => {
    if (user !== null && status === 'authenticated') {
      void navigate(redirectTo, { replace: true });
    }
  }, [navigate, redirectTo, status, user]);

  const onSubmit = handleSubmit(async (values) => {
    await signIn(values);
  });

  const fillDemo = (): void => {
    setValue('email', DEMO_EMAIL, { shouldValidate: true });
    setValue('password', DEMO_PASSWORD, { shouldValidate: true });
  };

  const busy = isSubmitting || status === 'pending';

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4 py-10 md:py-16">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl">Welcome back</h1>
        <p className="text-[var(--color-text-secondary)]">
          Sign in to manage your GGP wallet, dividends and preferences.
        </p>
      </div>

      <Button variant="secondary" size="sm" block onClick={fillDemo} className="justify-between">
        Use the demo account
        <span className="text-xs text-[var(--color-text-tertiary)]">
          {DEMO_EMAIL} · {DEMO_PASSWORD}
        </span>
      </Button>

      <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-5">
        <TextField
          label="Email address"
          type="email"
          autoComplete="email"
          inputMode="email"
          {...register('email')}
          {...(errors.email?.message !== undefined ? { error: errors.email.message } : {})}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          {...register('password')}
          {...(errors.password?.message !== undefined ? { error: errors.password.message } : {})}
        />

        {error !== null ? <Alert tone="error">{error}</Alert> : null}

        <Button type="submit" size="lg" block isLoading={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>

      <p className="text-sm text-[var(--color-text-secondary)]">
        New to GGP?{' '}
        <Link to="/signup" className="font-medium">
          Create one
        </Link>
      </p>
    </div>
  );
};
