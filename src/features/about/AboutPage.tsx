import { BookOpen, Scale, Sprout, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { mediaService } from '@/features/content/services/mediaService';
import { regionService } from '@/features/content/services/regionService';
import type { MediaContent, Region } from '@/db/schema';
import { formatGgpCompact } from '@/lib/utils/money';
import { LazyVideo } from './components/LazyVideo';

const VALUES = [
  {
    title: 'Heritage first',
    body: 'We fund enterprises that carry a place’s craft, language or land stewardship into the future.',
    icon: BookOpen,
  },
  {
    title: 'Open ledgers',
    body: 'Every member can trace where capital went and how a dividend was calculated.',
    icon: Scale,
  },
  {
    title: 'Local control',
    body: 'Companies are governed where they operate, not where the capital was raised.',
    icon: Sprout,
  },
  {
    title: 'Shared upside',
    body: 'Dividends return to members before any surplus is retained by the group.',
    icon: Users,
  },
] as const;

const LEADERSHIP = [
  { name: 'Nafula Wekesa', role: 'Chief Executive', region: 'Nairobi, Kenya' },
  { name: 'Inés Barrantes', role: 'Chief Financial Officer', region: 'Lima, Peru' },
  { name: 'Arun Deshmukh', role: 'Head of Member Trust', region: 'Pune, India' },
  { name: 'Hessa Al Mansoori', role: 'Director of Regional Funds', region: 'Dubai, UAE' },
] as const;

export const AboutPage = () => {
  const [media, setMedia] = useState<MediaContent[] | null>(null);
  const [regions, setRegions] = useState<Region[] | null>(null);

  useEffect(() => {
    let active = true;
    void mediaService.listMedia().then((items) => {
      if (active) {
        setMedia(items);
      }
    });
    void regionService.listRegions().then((items) => {
      if (active) {
        setRegions(items);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex flex-col gap-16 pb-16 md:gap-24 md:pb-24">
      <section className="mx-auto w-full max-w-[var(--layout-max)] px-4 pt-10 md:px-6 md:pt-16">
        <Badge>About GGP</Badge>
        <h1 className="mt-4 max-w-3xl text-balance">A heritage group built by its members, for its members.</h1>
        <p className="mt-4 max-w-2xl text-lg text-[var(--color-text-secondary)]">
          Global Group Of The People began in 2011 as five savings circles across three continents. Today it funds
          companies that keep communities standing — clinics, schools, solar grids, cooperatives — and returns the
          dividends to the people who made them possible.
        </p>
      </section>

      <section
        aria-labelledby="mission-heading"
        className="mx-auto w-full max-w-[var(--layout-max)] px-4 md:px-6"
      >
        <h2 id="mission-heading">Our mission</h2>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <div className="surface-card p-6">
            <h3 className="text-lg font-semibold">Fund the essential</h3>
            <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
              Capital goes to healthcare, education, agriculture and infrastructure — the sectors that hold a
              community together long after a funding round closes.
            </p>
          </div>
          <div className="surface-card p-6">
            <h3 className="text-lg font-semibold">Share the returns</h3>
            <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
              Dividends are distributed as GGP to member wallets. Members see the exact payout, period and company
              behind every credit.
            </p>
          </div>
          <div className="surface-card p-6">
            <h3 className="text-lg font-semibold">Keep it legible</h3>
            <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
              Every figure in the member wallet is stored in integer minor units and reconciles to the last
              transaction, so nobody has to take the balance on trust.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="stories-heading" className="mx-auto w-full max-w-[var(--layout-max)] px-4 md:px-6">
        <div className="flex flex-col gap-2">
          <h2 id="stories-heading">Stories from the field</h2>
          <p className="max-w-2xl text-[var(--color-text-secondary)]">
            Three short films on the humanities, community finance and global impact. Nothing loads from a video
            host until you press play.
          </p>
        </div>
        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {(media ?? []).map((item) => (
            <LazyVideo key={item.id} media={item} />
          ))}
          {media === null ? (
            <p role="status" className="text-sm text-[var(--color-text-secondary)]">
              Loading films…
            </p>
          ) : null}
        </div>
      </section>

      <section aria-labelledby="values-heading" className="mx-auto w-full max-w-[var(--layout-max)] px-4 md:px-6">
        <h2 id="values-heading">Our values</h2>
        <ul aria-label="Our values" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((value) => (
            <li key={value.title} className="surface-card flex flex-col gap-3 p-5">
              <span
                aria-hidden="true"
                className="grid size-10 place-items-center rounded-[var(--r-control)] bg-[var(--color-surface-sunken)]"
              >
                <value.icon className="size-5" strokeWidth={1.8} />
              </span>
              <h3 className="text-lg font-semibold">{value.title}</h3>
              <p className="text-sm text-[var(--color-text-secondary)]">{value.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="leadership-heading" className="mx-auto w-full max-w-[var(--layout-max)] px-4 md:px-6">
        <h2 id="leadership-heading">Leadership</h2>
        <p className="mt-2 max-w-2xl text-[var(--color-text-secondary)]">
          The group is led by members elected from the regions it serves. These profiles are illustrative for this
          demonstration.
        </p>
        <ul aria-label="Leadership team" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LEADERSHIP.map((person) => (
            <li key={person.name} className="surface-card flex flex-col gap-1 p-5">
              <span
                aria-hidden="true"
                className="mb-2 grid size-11 place-items-center rounded-[var(--r-pill)] bg-[var(--color-text-primary)] text-sm font-semibold text-[var(--color-text-inverse)]"
              >
                {person.name
                  .split(' ')
                  .map((part) => part.charAt(0))
                  .join('')}
              </span>
              <p className="font-display font-semibold">{person.name}</p>
              <p className="text-sm text-[var(--color-text-secondary)]">{person.role}</p>
              <p className="text-xs text-[var(--color-text-tertiary)]">{person.region}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="reach-heading" className="mx-auto w-full max-w-[var(--layout-max)] px-4 md:px-6">
        <h2 id="reach-heading">Global reach</h2>
        <div className="mt-6 overflow-hidden rounded-[var(--r-card)] border border-[var(--color-hairline)] bg-[var(--color-surface)]">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">Members, companies funded and capital deployed by region</caption>
            <thead>
              <tr className="border-b border-[var(--color-hairline)] text-[var(--color-text-secondary)]">
                <th scope="col" className="px-4 py-3 font-medium">
                  Region
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Members
                </th>
                <th scope="col" className="hidden px-4 py-3 text-right font-medium sm:table-cell">
                  Companies
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Capital
                </th>
              </tr>
            </thead>
            <tbody>
              {(regions ?? []).map((region) => (
                <tr key={region.id} className="border-b border-[var(--color-hairline)] last:border-0">
                  <th scope="row" className="px-4 py-3 font-medium">
                    {region.name}
                  </th>
                  <td className="font-numeric px-4 py-3 text-right">{region.membersCount.toLocaleString('en-GB')}</td>
                  <td className="font-numeric hidden px-4 py-3 text-right sm:table-cell">{region.companiesFunded}</td>
                  <td className="font-numeric px-4 py-3 text-right">{formatGgpCompact(region.totalFundedGgpCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[var(--layout-max)] px-4 md:px-6">
        <div className="surface-panel flex flex-col items-start gap-4 p-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl">Ready to hold a share of the group?</h2>
            <p className="mt-1 text-[var(--color-text-secondary)]">
              A GGP wallet takes a minute to open. Dividends begin with the next payout cycle.
            </p>
          </div>
          <div className="flex gap-3">
            <Button asChild size="lg">
              <Link to="/signup">Create account</Link>
            </Button>
            <Button asChild size="lg" variant="secondary">
              <Link to="/signin">Sign in</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};
