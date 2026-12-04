# Global Group Of The People — GGP web app

A demo-ready, mobile-first React 19 + TypeScript + Vite single-page app for **Global Group Of The People**: a member-owned heritage group that funds community companies and shares their dividends.

No backend. All data lives in a typed in-memory database seeded at startup, is read through service modules, and persists only *mutations* to `localStorage` via Zustand.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # 325 tests, 38 files
npm run test:coverage
npm run typecheck  # tsc --noEmit
npm run lint
npm run build      # tsc -b && vite build
```

## Demo account

```
demo@ggp.app / demo1234
```

The sign-in page has a one-click “Use the demo account” button. Every seeded member (`lucas@`, `mei@`, `priya@`, `omar@`, `sofia@`) uses the same password; `usr_priya` is deliberately in a pending-KYC state. New sign-ups create a real user + wallet at runtime and persist it on top of the seed — the seed itself is frozen and never mutated in place.

## Routes

| Route | Access | What it does |
| --- | --- | --- |
| `/` | public | Hero, mission, reach statistics, four feature cards |
| `/about` | public | Mission, values, leadership, regional reach table, three lazy video embeds |
| `/signin`, `/signup` | public | RHF + Zod forms, show/hide password, `aria-live` errors, redirect back to the blocked route |
| `/dashboard` | protected | Wallet summary, portfolio value, upcoming dividends, recent activity, quick actions |
| `/wallet` | protected | Balance card, card display, Send / Receive / Convert / Top-up, filterable + paginated activity, dividend sources, portfolio chart |
| `/settings` | protected | Profile, security, notification preferences, sign out |
| `*` | public | Designed 404 |

## Architecture

```
src/
├── app/                  router, providers, Zustand stores (auth, wallet, settings)
├── components/
│   ├── ui/               Button, TextField, SelectField, Sheet, Switch, Badge, Alert, EmptyState
│   └── shared/           AppShell, BrandMark, RequireAuth, RouteErrorBoundary, nav model
├── db/                   schema.ts, frozen seeds/*, getDb/resetDatabase, test factories
├── features/
│   ├── auth/             SignInPage, SignUpPage, authService, credential registry
│   ├── wallet/           WalletPage, CardDisplay (+CSS), charts, sheets, services
│   ├── portfolio/        company / holding / dividend services
│   ├── content/          user, exchange-rate, media, region services
│   ├── home | about | dashboard | settings | not-found
├── lib/                  tokens.css, utils (money, dates, errors, sleep, ids), hooks, validation
└── styles/index.css      Tailwind 4 + semantic tokens + global type
```

Rules the code keeps:

- **No `any`**, no `.js` files, exhaustive unions, strict TS with `noUncheckedIndexedAccess`.
- **Money is integer minor units** (`GgpCents`) end to end; conversion happens in integers and the value is only formatted at the render boundary (`formatGGP`, `formatFiat`).
- **Dates are ISO 8601 strings** (`IsoDate`), never `Date` objects in the model.
- **Flat foreign keys**, joined inside services — never nested objects in entities.
- **Components and hooks never import `src/db/seeds/`**; ESLint `no-restricted-imports` enforces it. Only services touch `src/db/`.
- **Typed domain errors**: `InvalidAmountError`, `InsufficientFundsError`, `SelfTransferError`, `UnknownCounterpartyError`, `InvalidCredentialsError`, `UnknownResourceError`.
- Services simulate 200–500 ms latency (`sleep`), which collapses to ~5 ms under `window.__GGP_TEST_MODE__` so tests stay fast.

## Data layer

Six users, ten companies, 44 chained transactions, 19 dividend payouts, 7 holdings, 2 cards, 10 exchange rates, 3 videos, 5 regions. The seed is deep-frozen and cloned into a mutable `Database` on boot; `resetDatabase()` restores it for tests.

Invariants asserted by `src/db/__tests__/seed-integrity.test.ts`:

- every wallet's balance equals its newest transaction's `balanceAfterGgpCents`, and every transaction chains back to the opening balance;
- no orphan foreign keys and no duplicate IDs;
- all seven `TransactionType`s appear at least twice for `usr_demo`;
- `demoCredentials` covers every seeded email.

## Persistence

| Key | Contents |
| --- | --- |
| `ggp.auth.v1` | `{ user, session }` only |
| `ggp.wallet.v1` | `{ wallet, transactions }` (mutations appended over the seed) |
| `ggp.settings.v1` | profile snapshot + preferences |

On rehydrate the persisted wallet and transactions are re-applied over the fresh seed, so a reload shows the same balances without ever storing the seed itself.

## Design system

- Semantic CSS custom properties in `src/lib/tokens.css` — `--color-bg`, `--color-surface`, `--color-text-primary`, `--color-accent: #0071e3`, etc. Components use tokens only; no raw greys or hex values.
- Accent blue is reserved for interactive elements. Status is always colour **plus** an icon or text label.
- Icons come from **Phosphor** — weights are chosen per context (`fill` for status and nav, `bold` for affordances, `regular` for inline marks). No Lucide icons remain.
- Every icon is imported through the single barrel `src/components/ui/icons.ts`. Deep per-icon entry points are re-exported from there so Vite pre-bundles only the 38 glyphs in use instead of the whole 1,512-icon set, and an ESLint `no-restricted-imports` rule stops anyone importing `@phosphor-icons/react` directly (which would pull in ~17 MB in dev).
- Montserrat (headings) + Dosis (body), `font-display: swap`, 1.125 modular scale, 400 default weight, antialiased.
- 8 px spacing scale, semantic radii (`--r-pill`, `--r-card`, `--r-panel`, `--r-sheet`), two-layer shadows.
- All motion — including the card’s 3D hover tilt — is gated behind `prefers-reduced-motion: no-preference`.

## Credit card component

`src/features/wallet/components/CardDisplay.tsx` + `CardDisplay.css` reimplements the CodePen card layout in GGP branding: world-map SVG backdrop with a radial sheen, rotated diamond GGP badge, gold SIM chip, embossed tabular card number with a sub-label, expiry block, cardholder name and a network mark. Three themes (`graphite`, `silver`, `midnight`) are driven entirely by CSS custom properties on `[data-theme]`. A frozen card shows a “Frozen” badge and dims. The card is a non-interactive `group` by default with a full accessible name (`GGP debit card ending 4242`), or a keyboard-operable `button` when a selection handler is supplied.

## Accessibility & quality gates

- Skip link, landmarks, semantic tables, labelled controls, `aria-live` for async status, focus-visible rings from `--color-focus`.
- Radix Dialog powers the sheets (focus trap, Escape, focus restore).
- The portfolio chart is an SVG `role="img"` with a described summary **and** a `<details>` data table.
- At least one `axe` assertion per page.
- Current gates: `tsc --noEmit` clean, ESLint 0 errors, 325 tests passing, coverage ≈ 90% statements / 83% branches.

## Notes

- Video embeds stay off until you press play; they then load from `youtube-nocookie.com` or `player.vimeo.com` with `loading="lazy"` and no autoplay flag.
- The seeded video URLs are placeholders — swap `src/db/seeds/media.seed.ts` for real open-content videos.
- This is a demonstration build: no real payments, no real identity checks, and credentials live only in the browser.
