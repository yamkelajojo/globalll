import { ArrowRight, Bank, GlobeHemisphereWest, HandCoins, Users } from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useAuthStore } from '@/app/stores/authStore';
import { Button } from '@/components/ui/button';
import { regionService, type ReachTotals } from '@/features/content/services/regionService';
import { formatGgpCompact } from '@/lib/utils/money';

interface Highlight {
  title: string;
  body: string;
  icon: Icon;
}

const HIGHLIGHTS: readonly Highlight[] = [
  {
    title: 'Global impact',
    body: 'Member capital reaches community-owned clinics, schools and solar grids across five regions.',
    icon: GlobeHemisphereWest,
  },
  {
    title: 'GGP wallet',
    body: 'Hold, send and convert GGP with a wallet built on integer minor units, so the ledger always balances.',
    icon: Bank,
  },
  {
    title: 'Dividend portfolio',
    body: 'Track every company you part-fund and follow each quarterly, monthly or annual payout.',
    icon: HandCoins,
  },
  {
    title: 'Community',
    body: 'Every decision is published to members first, and dividends return to the households that generated them.',
    icon: Users,
  },
];

const Section = ({ children, className }: { children: ReactNode; className?: string }) => (
  <section className={`mx-auto w-full max-w-[var(--layout-max)] px-4 md:px-6 ${className ?? ''}`}>{children}</section>
);

export const HomePage = () => {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = status === 'authenticated' && user !== null;
  const [reach, setReach] = useState<ReachTotals | null>(null);

  useEffect(() => {
    let active = true;
    void regionService.getReachTotals().then((totals) => {
      if (active) {
        setReach(totals);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex flex-col">
      <Section className="pt-10 pb-12 md:pt-20 md:pb-20">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div className="flex flex-col gap-6">
            <p className="inline-flex w-fit items-center gap-2 rounded-[var(--r-pill)] bg-[var(--color-surface)] px-3 py-1 text-xs font-medium text-[var(--color-text-secondary)] shadow-[var(--shadow-card)]">
              <span aria-hidden="true" className="size-1.5 rounded-[var(--r-pill)] bg-[var(--color-success)]" />
              Member-owned since 2011
            </p>
            <h1 className="text-balance">
              A global heritage group that funds the companies people actually depend on.
            </h1>
            <p className="max-w-xl text-lg text-[var(--color-text-secondary)]">
              Global Group Of The People is a member-owned group that funds heritage-driven companies in healthcare,
              education, agriculture and infrastructure — then shares the dividends with every member, in every
              region it works in.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              {isAuthenticated ? (
                <Button asChild size="lg">
                  <Link to="/dashboard">
                    Open dashboard
                    <ArrowRight aria-hidden="true" className="size-4" weight="bold" />
                  </Link>
                </Button>
              ) : (
                <Button asChild size="lg">
                  <Link to="/signup">Create account</Link>
                </Button>
              )}
              <Button asChild size="lg" variant="secondary">
                <Link to="/about">Learn more</Link>
              </Button>
            </div>
            {isAuthenticated ? null : (
              <p className="text-sm text-[var(--color-text-secondary)]">
                Already a member?{' '}
                <Link to="/signin" className="font-medium">
                  Sign in
                </Link>
              </p>
            )}
          </div>

          <aside
            aria-label="Member reach"
            className="surface-panel flex flex-col gap-5 p-6 md:p-8"
          >
            <h2 className="text-sm font-medium tracking-[0.14em] text-[var(--color-text-tertiary)] uppercase">
              Reach today
            </h2>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-5">
              <div className="col-span-2">
                <dt className="text-sm text-[var(--color-text-secondary)]">Members</dt>
                <dd className="font-numeric text-4xl font-semibold">
                  {reach === null ? '—' : `${reach.membersCount.toLocaleString('en-GB')}+`}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--color-text-secondary)]">Companies funded</dt>
                <dd className="font-numeric text-2xl font-semibold">{reach === null ? '—' : reach.companiesFunded}</dd>
              </div>
              <div>
                <dt className="text-sm text-[var(--color-text-secondary)]">Capital deployed</dt>
                <dd className="font-numeric text-2xl font-semibold">
                  {reach === null ? '—' : formatGgpCompact(reach.totalFundedGgpCents)}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-[var(--color-text-tertiary)]">
              Figures are illustrative and drawn from the GGP regional register.
            </p>
          </aside>
        </div>
      </Section>

      <Section className="pb-12 md:pb-20">
        <h2 className="mb-6">What members get</h2>
        <ul aria-label="What members get" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {HIGHLIGHTS.map((highlight) => (
            <li key={highlight.title} className="surface-card flex flex-col gap-3 p-5">
              <span
                aria-hidden="true"
                className="grid size-10 place-items-center rounded-[var(--r-control)] bg-[var(--color-surface-sunken)] text-[var(--color-text-primary)]"
              >
                <highlight.icon className="size-5" />
              </span>
              <h3 className="font-display text-lg font-semibold">{highlight.title}</h3>
              <p className="text-sm text-[var(--color-text-secondary)]">{highlight.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section className="pb-16 md:pb-24">
        <div className="surface-panel flex flex-col items-start gap-4 p-8 md:flex-row md:items-center md:justify-between md:p-10">
          <div className="flex flex-col gap-2">
            <h2 className="text-2xl">Dividends return to the people who created the value.</h2>
            <p className="max-w-xl text-[var(--color-text-secondary)]">
              Members hold fractional units in each company GGP funds. Payouts arrive in the wallet, and the full
              ledger stays visible.
            </p>
          </div>
          <Button asChild size="lg" variant="secondary">
            <Link to={isAuthenticated ? '/wallet' : '/signup'}>
              {isAuthenticated ? 'Go to wallet' : 'Start a wallet'}
            </Link>
          </Button>
        </div>
      </Section>
    </div>
  );
};
