import { Compass } from 'lucide-react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';

export const NotFoundPage = () => (
  <div className="mx-auto flex w-full max-w-lg flex-col items-center gap-5 px-4 py-20 text-center">
    <span
      aria-hidden="true"
      className="grid size-14 place-items-center rounded-[var(--r-panel)] bg-[var(--color-surface)] text-[var(--color-accent)] shadow-[var(--shadow-card)]"
    >
      <Compass className="size-6" strokeWidth={1.8} />
    </span>
    <p className="font-numeric text-sm tracking-[0.28em] text-[var(--color-text-tertiary)] uppercase">404</p>
    <h1 className="text-3xl">This page is off the map.</h1>
    <p className="text-[var(--color-text-secondary)]">
      The address you followed does not exist in GGP. It may have moved when the wallet was rebuilt, or the link
      may have been mistyped.
    </p>
    <div className="flex flex-wrap justify-center gap-3">
      <Button asChild size="lg">
        <Link to="/">Back to home</Link>
      </Button>
      <Button asChild size="lg" variant="secondary">
        <Link to="/wallet">Open wallet</Link>
      </Button>
    </div>
  </div>
);
