# Motion system

The web app animates with the platform only: CSS transitions, CSS keyframe
animations, and CSS custom properties written from small hooks. There is no
animation runtime — no Reanimated, no Motion/Framer, no GSAP. Everything here
ships inside the same CSS bundle the app already needed, and every animation is
a `transform` or an `opacity` change.

## Why web-native

| Option | Verdict |
| --- | --- |
| CSS transitions + keyframes (chosen) | Runs off the main thread for compositor-friendly properties, costs ~6.7 kB of unminified CSS, needs no dependency, and survives the existing Vite/React-DOM build untouched. |
| Motion / Framer Motion | ~40 kB gzipped added to the critical path for behaviour CSS already gives us; forces a component wrapper around every animated node. |
| Reanimated + Gesture Handler | React Native runtimes. Installing them in a React-DOM app breaks the bundle; the 400-test suite depends on today's build. Rejected. |
| Web Animations API by hand | The right tool for "wait for this to finish" cases, and we use it only through CSS classes (the browser builds the same `Animation` objects under the hood). Driving every transition through `element.animate()` would move orchestration into JavaScript for no visual gain. |

## Tokens — `src/design/motion.ts`

Components never write a duration, an easing curve, or a spring stiffness. They
import an alias:

```ts
import { motion } from '@/design/motion';

style={{ '--enter-duration': `${motion.enter.durationMs}ms` }}
```

| Alias | Kind | Duration | Curve | Used for |
| --- | --- | --- | --- | --- |
| `motion.enter` | timing | 350ms | decelerate | things arriving: cards, screens, feedback, player |
| `motion.exit` | timing | 180ms | accelerate | things leaving; exits are always faster than entrances |
| `motion.state` | timing | 250ms | standard | state changes: overlay fade, focus lift |
| `motion.stage` | timing | 350ms | standard | route-level cross-fade |
| `motion.press` | spring (ζ 1.0) | 160ms | `linear()` | press-down scale |
| `motion.sheet` | spring (ζ 0.9) | 320ms | `linear()` | sheet panel rise/fall |
| `motion.emphasis` | spring (ζ 0.7) | 400ms | `linear()` | balance settle, success pop |
| `motion.stagger` | — | 35ms/item, 210ms cap | — | list entrances |

Raw `duration` (`instant`/`micro`/`fast`/`base`/`deliberate`/`slow`), `easing`
(`decelerate`/`accelerate`/`standard`/`linear`), and `spring`
(`press`/`sheet`/`gesture`/`emphasis`) exist for building new aliases. Geometry
lives in `translate` (`enterLift` 10, `itemLift` 8, `focusLift` 4), `scale`
(`press` .96, `enterFrom` .98, `cardFrom` .94, `focusTo` 1.02, `toggleFrom`
1.06), and `opacity` (`skeleton` .5).

Springs become CSS: `src/design/spring.ts` simulates a damped oscillator
(damping ratio + response, 600 samples) and emits a `linear()` easing string, so
a spring is a cubic curve the browser can run natively. 40-stop output is too
coarse to be monotonic — the sampler always uses 600.

## Primitives — `src/motion/`

| Component | Behaviour | Reduced motion |
| --- | --- | --- |
| `PressableScale` | scales to `.96` while pressed (pointer only, never on keyboard activation) | no scale; a 0.72 opacity dim instead |
| `EnterTransition` | one-shot lift + settle from `--enter-scale` on mount | animation dropped; content simply present |
| `ExitTransition` | keeps content mounted for `motion.exit`, then unmounts; `data-state="closing"` drives the leave keyframe | unmounts synchronously |
| `StaggeredList` | `<ul>` with a 35ms-per-item delay, capped at 210ms | every item animates at 0ms |
| `SheetSpring` | Radix Dialog + spring panel; dismiss interrupts the rise | opacity-free, immediate |
| `SkeletonPulse` | opacity pulse between 1 and `.5` | static block |
| `FocusLift` | lifts and scales `1.02` while a child holds focus | no transform |
| `ScreenTransition` | opacity cross-fade keyed on `location.pathname` | none |
| `SharedBalanceCard` | stable `view-transition-name: ggp-balance` + settle on value change | no settle |

Every primitive emits `data-motion="motion" | "reduced"` and reads
`prefers-reduced-motion` through `useReducedMotion` (a `useSyncExternalStore`
over `matchMedia`, so an OS change mid-session is honoured immediately).

## Screen choreography

- **Login → home:** route content lives inside one `ScreenTransition` in the
  shell, keyed on the pathname, so any navigation cross-fades in 350ms.
- **Tab switches:** same component — the tab bar is just a `NavLink`, so a tab
  change is a pathname change is a cross-fade. No horizontal slide: the tab bar
  is persistent, and sliding under it looks wrong.
- **Balance + card entrance:** `WalletPage` wraps the balance in
  `EnterTransition` and the card in `EnterTransition` with `fromScale:
  scale.cardFrom` (.94) keyed on card id, so switching cards replays the reveal.
- **Card reveal / tilt:** the 3D tilt survives, CSS-only. `CardDisplay` writes
  `--tilt-x` / `--tilt-y` with `setProperty` on pointer move and the CSS
  transitions `transform` alone. No React state, no render per pointer event.
- **Stagger list:** dashboard recent activity uses `StaggeredList`.
- **Video play:** `LazyVideo` reserves its 16:9 box, then cross-fades the iframe
  in; no third-party request until play.
- **Sheets:** every wallet sheet (send, top-up, convert, receive, dividend
  detail) uses `SheetSpring`.
- **Error / success:** `Alert` enters with a 4px lift, and only the success icon
  pops (scale .6 → 1). Live-region semantics are unchanged: errors stay
  `assertive`, everything else `polite`.

## Accessibility and reduced motion

- `prefers-reduced-motion: reduce` removes every transform and every entrance
  animation. Nothing becomes invisible or unreachable — content is present in
  its final position, and exits happen immediately.
- Animations never replace meaning: the pulse on a skeleton is doubled by
  `aria-hidden` plus an optional `role="status"` label, and the spinner still
  ships with text or `aria-busy`.
- Every interactive element keeps a visible focus ring; animated wrappers do not
  swallow focus (`FocusLift` uses capture-phase handlers and `data-focused`).
- No animation runs on a frequently repeated interaction (typing, scrolling,
  filtering, hovering a nav item). Press scale is the only per-interaction
  motion, at 160ms.

## Performance guardrails

Rules, enforced by review and by the CSS below:

1. Animate `transform` and `opacity` only. All 13 keyframes in `motion.css`
   touch nothing else (verified against the built stylesheet).
2. No animated `box-shadow`, `filter`, `width`, `height`, `top`, or `left`.
   The wallet card used to transition its shadow on hover; that is gone, and the
   card's hover state is a static shadow change.
3. No `setState` per pointer move. The only per-frame write in the app is the
   card's `--tilt-x`/`--tilt-y` custom properties, which do not re-render React.
4. `will-change: transform` only on the card and the pressable, both released
   under reduced motion.
5. Entrance animations are one-shot keyframes (`animation-fill-mode: both`)
   rather than mounted `transition` toggles, so nothing waits for a second
   render to start moving.
6. No animation on the critical path: everything is inside the existing single
   CSS chunk (no extra request) and no JS is added to first paint.

### Measured cost

| Metric | Value |
| --- | --- |
| `motion.css` | 6.7 kB raw / ~1.4 kB gzipped |
| Motion TypeScript (`design/motion.ts` + `design/spring.ts` + 10 primitives) | 19.5 kB raw, tree-shaken into existing route chunks |
| New network requests | 0 |
| Animated properties across all keyframes | `opacity`, `transform` only |
| Main-thread React renders caused by motion | 0 (press state lives in the DOM via `data-pressed`… see note) |
| Build | `tsc -b && vite build` green; largest CSS chunk 40.1 kB raw / 8.25 kB gzip |

Note: `PressableScale` and `FocusLift` hold one boolean each so CSS can react to
pointer/focus state; these are per-interaction, not per-frame.

## Testing

Motion is tested for behaviour, never for easing values: 67 tests across
`src/design/__tests__` and `src/motion/__tests__`, plus motion assertions inside
`LazyVideo`, `feedback`, and `DashboardPage` tests.

- Tokens and springs: 11 tests (monotonicity, overshoot ordering, clamping,
  `linear()` string shape).
- Primitives: press/enter/stagger/focus/skeleton behaviour, accessible names,
  axe checks, and one reduced-motion snapshot per primitive.
- Continuity: exit timing, reduced-motion unmount, balance settle and its
  reset, `view-transition-name`.
- Screens: `ScreenTransition` route keying and reduced-motion snapshot; video
  cross-fade and its reduced-motion path; alert entrance, tone-driven icon
  animation, live-region politeness.

Reduced-motion snapshots pin the final styles with motion disabled — if a
transform ever reappears in the reduced path, the snapshot fails.

```bash
npx vitest run        # 46 files, 409 tests
npx tsc --noEmit      # clean
npx eslint .          # 0 errors
npm run build         # green
```
