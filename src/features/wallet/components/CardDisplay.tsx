import { Snowflake } from '@phosphor-icons/react';
import { useCallback, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import type { Card } from '@/db/schema';
import { cn } from '@/lib/utils/cn';
import './CardDisplay.css';

const MASK_BLOCK = '••••';

export const maskPrimaryNumber = (last4: string): string =>
  `${MASK_BLOCK} ${MASK_BLOCK} ${MASK_BLOCK} ${last4.padStart(4, '0').slice(-4)}`;

const formatExpiry = (month: number, year: number): string =>
  `${String(month).padStart(2, '0')}/${String(year).slice(-2)}`;

const WorldMapPattern = () => (
  <svg
    aria-hidden="true"
    focusable="false"
    viewBox="0 0 400 252"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.1"
  >
    <g opacity="0.85">
      <path d="M52 78c8-14 26-22 41-18s21 16 15 27-24 18-36 15-25-10-20-24Z" />
      <path d="M86 116c11-4 21 3 24 14s-2 26-10 34-18 6-21-6-3-38 7-42Z" />
      <path d="M118 62c14-8 33-4 39 8s-4 24-18 27-33-2-34-13 4-17 13-22Z" />
      <path d="M150 40c22-10 54-9 74 3s16 30-2 39-48 9-66-1-24-31-6-41Z" />
      <path d="M196 96c9-3 17 4 17 14s-7 21-16 20-14-9-13-19 4-12 12-15Z" />
      <path d="M228 62c17-6 38 0 47 13s5 31-9 37-34 1-43-11-11-33 5-39Z" />
      <path d="M273 118c10-3 19 4 20 14s-8 18-17 16-14-8-13-17 3-11 10-13Z" />
      <path d="M300 44c13-5 30 0 35 10s-4 21-17 23-27-2-29-12 3-17 11-21Z" />
      <path d="M146 168c12-5 27 1 29 11s-9 18-21 17-22-6-20-16 5-9 12-12Z" />
      <path d="M330 148c8-2 17 3 18 11s-6 15-15 14-14-6-13-14 3-9 10-11Z" />
    </g>
  </svg>
);

export interface CardDisplayProps {
  card: Card;
  className?: string;
  onSelect?: (cardId: Card['id']) => void;
  selected?: boolean;
}

export const CardDisplay = ({ card, className, onSelect, selected = false }: CardDisplayProps) => {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const interactive = onSelect !== undefined;
  const label = `GGP ${card.type} card ending ${card.last4}`;

  const handlePointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    const node = surfaceRef.current;
    if (node === null || typeof window.matchMedia !== 'function') {
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    if (window.matchMedia('(hover: none)').matches) {
      return;
    }
    const rect = node.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: Number(x.toFixed(3)), y: Number(y.toFixed(3)) });
  }, []);

  const resetTilt = useCallback(() => {
    setTilt({ x: 0, y: 0 });
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (!interactive) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect?.(card.id);
    }
  };

  const tiltStyle = {
    ['--tilt-x' as string]: String(tilt.x),
    ['--tilt-y' as string]: String(tilt.y),
  } satisfies CSSProperties;

  return (
    <div
      ref={surfaceRef}
      data-card-surface=""
      data-theme={card.theme}
      data-status={card.status}
      data-interactive={interactive}
      data-selected={selected}
      data-tilt={!interactive}
      className={cn('ggp-card', className)}
      style={interactive ? undefined : tiltStyle}
      role={interactive ? 'button' : 'group'}
      aria-label={interactive ? `${label}, ${card.status}` : `${label}, ${card.status}`}
      tabIndex={interactive ? 0 : undefined}
      aria-pressed={interactive ? selected : undefined}
      onClick={
        interactive
          ? () => {
              onSelect?.(card.id);
            }
          : undefined
      }
      onKeyDown={interactive ? handleKeyDown : undefined}
      onPointerMove={interactive ? undefined : handlePointerMove}
      onPointerLeave={interactive ? undefined : resetTilt}
    >
      <div className="ggp-card__map">
        <WorldMapPattern />
      </div>

      {card.status === 'frozen' ? (
        <p className="ggp-card__frozen">
          <Snowflake aria-hidden="true" className="size-2.5" weight="bold" />
          Frozen
        </p>
      ) : null}

      <div className="ggp-card__body">
        <header className="ggp-card__header">
          <div className="ggp-card__brand">
            <div className="ggp-card__badge" aria-hidden="true">
              <span>GGP</span>
            </div>
            <div className="ggp-card__brand-text">
              <span className="ggp-card__brand-name">Global Group Of The People</span>
              <span className="ggp-card__brand-meta">
                {card.type === 'credit' ? 'Credit · Heritage' : 'Debit · Heritage'}
              </span>
            </div>
          </div>
        </header>

        <div className="ggp-card__chip" aria-hidden="true" />

        <div className="ggp-card__number">
          <p className="ggp-card__number-digits">{maskPrimaryNumber(card.last4)}</p>
          <p className="ggp-card__number-sub" aria-hidden="true">
            {card.last4}
          </p>
        </div>

        <footer className="ggp-card__footer">
          <div>
            <div className="ggp-card__expiry">
              <span className="ggp-card__label">Expires end</span>
              <span className="ggp-card__value">{formatExpiry(card.expiryMonth, card.expiryYear)}</span>
            </div>
            <p className="ggp-card__holder">{card.holderName}</p>
          </div>
          <div className="ggp-card__network" aria-hidden="true">
            <span className="ggp-card__network-mark" />
            <span className="ggp-card__network-mark" />
            <span>GGP</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
