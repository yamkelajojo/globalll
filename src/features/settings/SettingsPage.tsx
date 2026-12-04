import { zodResolver } from '@hookform/resolvers/zod';
import { SignOut } from '@/components/ui/icons';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { useAuthStore } from '@/app/stores/authStore';
import { useSettingsStore } from '@/app/stores/settingsStore';
import { StatusPill } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { SelectField, TextField } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';
import { FIAT_CODES, profileSchema, type ProfileValues } from '@/lib/validation/schemas';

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

const KYC_LABELS = {
  verified: { tone: 'success' as const, label: 'Identity verified' },
  pending: { tone: 'warning' as const, label: 'Verification pending' },
  unverified: { tone: 'neutral' as const, label: 'Verification required' },
};

export const SettingsPage = () => {
  const navigate = useNavigate();
  const authUser = useAuthStore((state) => state.user);
  const signOut = useAuthStore((state) => state.signOut);
  const profile = useSettingsStore((state) => state.profile);
  const notifications = useSettingsStore((state) => state.notifications);
  const security = useSettingsStore((state) => state.security);
  const load = useSettingsStore((state) => state.load);
  const saveProfile = useSettingsStore((state) => state.saveProfile);
  const toggleNotification = useSettingsStore((state) => state.toggleNotification);
  const toggleSecurity = useSettingsStore((state) => state.toggleSecurity);
  const savedAt = useSettingsStore((state) => state.savedAt);
  const storeError = useSettingsStore((state) => state.error);
  const clearError = useSettingsStore((state) => state.clearError);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { displayName: '', country: 'ZA', preferredFiat: 'ZAR', locale: 'en-ZA' },
  });

  useEffect(() => {
    if (authUser !== null) {
      void load(authUser.id);
    }
  }, [authUser, load]);

  useEffect(() => {
    if (profile !== null) {
      reset({
        displayName: profile.displayName,
        country: profile.country,
        preferredFiat: profile.preferredFiat,
        locale: profile.locale,
      });
    }
  }, [profile, reset]);

  const onSubmit = handleSubmit(async (values) => {
    await saveProfile(values);
  });

  const handleSignOut = async (): Promise<void> => {
    await signOut();
    void navigate('/');
  };

  const kyc = KYC_LABELS[profile?.kycStatus ?? 'unverified'];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8 md:px-6 md:py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl">Settings</h1>
        <p className="text-[var(--color-text-secondary)]">
          Manage how GGP reaches you and who can see your member profile.
        </p>
      </header>

      {savedAt !== null ? <Alert tone="success">Profile updated.</Alert> : null}
      {storeError !== null ? (
        <Alert tone="error">
          {storeError}
          <button type="button" onClick={clearError} className="mt-1 w-fit text-xs underline">
            Dismiss
          </button>
        </Alert>
      ) : null}

      <section aria-labelledby="profile-heading" className="surface-card flex flex-col gap-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="profile-heading" className="text-lg font-semibold">
            Profile
          </h2>
          <StatusPill tone={kyc.tone}>{kyc.label}</StatusPill>
        </div>

        <form noValidate onSubmit={(event) => void onSubmit(event)} className="flex flex-col gap-4">
          <TextField
            label="Display name"
            autoComplete="name"
            {...register('displayName')}
            {...(errors.displayName?.message !== undefined ? { error: errors.displayName.message } : {})}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Country" options={COUNTRIES} {...register('country')} />
            <SelectField
              label="Preferred currency"
              options={FIAT_OPTIONS}
              hint="Used for the fiat equivalent of your balance."
              {...register('preferredFiat')}
            />
          </div>
          <p className="text-sm text-[var(--color-text-secondary)]">
            Email address: <span className="font-medium text-[var(--color-text-primary)]">{profile?.email ?? '—'}</span>
          </p>
          <div>
            <Button type="submit" isLoading={isSubmitting}>
              Save changes
            </Button>
          </div>
        </form>
      </section>

      <section aria-labelledby="security-heading" className="surface-card flex flex-col gap-2 p-6">
        <h2 id="security-heading" className="text-lg font-semibold">
          Security
        </h2>
        <div className="divide-y divide-[var(--color-hairline)]">
          <Switch
            id="twoFactor"
            label="Two-factor authentication"
            description="Require a one-time code from your authenticator app at sign-in."
            checked={security.twoFactorEnabled}
            onCheckedChange={() => {
              toggleSecurity('twoFactorEnabled');
            }}
          />
          <Switch
            id="loginAlerts"
            label="Sign-in alerts"
            description="Email me whenever a new device signs in to my account."
            checked={security.loginAlerts}
            onCheckedChange={() => {
              toggleSecurity('loginAlerts');
            }}
          />
        </div>
      </section>

      <section aria-labelledby="notifications-heading" className="surface-card flex flex-col gap-2 p-6">
        <h2 id="notifications-heading" className="text-lg font-semibold">
          Notifications
        </h2>
        <div className="divide-y divide-[var(--color-hairline)]">
          <Switch
            id="dividendAlerts"
            label="Dividend alerts"
            description="Tell me when a dividend is scheduled, paid or adjusted."
            checked={notifications.dividends}
            onCheckedChange={() => {
              toggleNotification('dividends');
            }}
          />
          <Switch
            id="transferAlerts"
            label="Transfer alerts"
            description="Notify me when GGP arrives in or leaves my wallet."
            checked={notifications.transfers}
            onCheckedChange={() => {
              toggleNotification('transfers');
            }}
          />
          <Switch
            id="productUpdates"
            label="Product updates"
            description="Occasional notes on new regional funds and wallet features."
            checked={notifications.productUpdates}
            onCheckedChange={() => {
              toggleNotification('productUpdates');
            }}
          />
        </div>
      </section>

      <section aria-labelledby="account-heading" className="surface-card flex flex-col gap-3 p-6">
        <h2 id="account-heading" className="text-lg font-semibold">
          Account
        </h2>
        <p className="text-sm text-[var(--color-text-secondary)]">
          Signing out clears the session on this device. Your wallet data stays stored on this browser until you
          reset it.
        </p>
        <div>
          <Button variant="danger" onClick={() => void handleSignOut()}>
            <SignOut aria-hidden="true" className="size-4" />
            Sign out
          </Button>
        </div>
      </section>
    </div>
  );
};
