# UI Tokens

Design tokens for ListBud, implemented with Tailwind CSS v4. Every colour, font, size, radius, shadow and motion value used in code comes from this file. `DESIGN.md` (the CircleCI analysis) explains the look behind each token; this file is the implementation. If the two disagree, `DESIGN.md` wins, except for the additions and changes listed below.

Never hardcode a hex value or use a raw Tailwind colour class in a component. Chart code reads tokens at runtime through `readToken()`; it never contains hex literals.

---

## How to Use

Tailwind v4 generates utilities from `@theme` variables:

- `--color-primary` gives `bg-primary`, `text-primary`, `border-primary`, `fill-primary`, `stroke-primary`
- `--text-heading-md` (with its line height and weight) gives `text-heading-md`
- `--font-display` gives `font-display`
- `--radius-lg` gives `rounded-lg`
- `--shadow-float` gives `shadow-float`
- `--ease-out-soft` gives `ease-out-soft`

```tsx
// Correct: token utilities
<div className="rounded-lg bg-surface p-4 text-ink">

// Correct: component from @listbud/ui
<StatusBadge status="due-soon" />

// Correct: chart code reads a token at runtime
const current = readToken("--color-accent-blue");

// Never: hex in classes, inline styles or chart code
<div className="bg-[#00db75]">                 // forbidden

// Never: default Tailwind palette (it is removed, so this produces no CSS)
<div className="bg-green-400 text-gray-700">     // forbidden
```

The default Tailwind palette is removed with `--color-*: initial`, so only ListBud colours exist. If a class like `bg-gray-100` produces no style, that is by design.

### What comes from DESIGN.md, and what was added

Token names match `DESIGN.md`. All colours, all radii and the shadow are its exact values. `DESIGN.md` describes a marketing site seen on a desktop, so an app on a 360 px phone needs a few more decisions. This is the complete list.

| Addition or change | Value | Why |
|---|---|---|
| `--text-status` | 12 px, weight 700 | Bill status is information. The 10 px `badge` size is too small to read on a phone. `badge` stays for decorative labels such as "Sample data" |
| `--text-stat-phone` | 40 px, weight 500 | `stat` at 57 px does not leave room for ₱12,450.75 inside a card at 360 px |
| `--color-mute`, `--color-danger`, `--color-danger-pale` | Aliases of `slate-edge`, `badge-coral-ink`, `badge-coral` | Names that say what the colour is for. No new colours |
| Button height | 48 px instead of 47 px | Android's minimum touch target |
| 1 px border on status badges | The badge's own ink at 30 percent | `badge-cream` on white has a contrast of 1.05 to 1. Without a border the pill cannot be seen |
| `--container-phone` | 480 px | Keeps phone screens readable on a tablet |
| Motion durations and easing | 120, 200, 300 ms | `DESIGN.md` has no motion values |
| `button-primary` arrow | Only on actions that lead to another screen | "Save" with an arrow would promise a next step |

Not carried over, because they only make sense on a marketing page: `display`, `quote`, pricing cards, testimonial cards, logo frames, announcement bars, the footer and `strip-glass-cta`.

---

## File Locations

| File | Purpose |
|---|---|
| `packages/ui/src/styles/tokens.css` | The `@theme` block below. Single source of truth. |
| `packages/ui/src/styles/shadcn.css` | Maps shadcn semantic variables to ListBud tokens |
| `packages/ui/src/styles/fonts.css` | Font-face rules for the self-hosted fonts |
| `packages/ui/src/styles/base.css` | Page background, text colour, focus outline, reduced motion, safe areas |
| `packages/ui/src/styles/globals.css` | Imports the four files above and defines the shared button and panel recipes |
| `packages/ui/src/tokens.ts` | `readToken()`, `statusTokens`, `chartTokens` |
| `packages/ui/src/lib/cn.ts` | `cn()` with the custom text sizes registered |
| `apps/web/src/app.css` | Imports Tailwind and `@listbud/ui/styles`, and declares `@source` paths |

---

## tokens.css: Complete Token Definition

```css
/* packages/ui/src/styles/tokens.css */

@theme static {
  /* Remove Tailwind's defaults. Only ListBud tokens exist. */
  --color-*: initial;
  --font-*: initial;
  --text-*: initial;
  --font-weight-*: initial;
  --radius-*: initial;
  --shadow-*: initial;
  --inset-shadow-*: initial;
  --drop-shadow-*: initial;
  --breakpoint-*: initial;
  --animate-*: initial;

  /* ───────── Brand and action ───────── */
  --color-primary: #00db75;
  --color-on-primary: #005700;
  --color-primary-edge: #48a35a;
  --color-primary-glow: #00f583;
  --color-arrow-green: #00b35f;
  --color-accent-blue: #0055ff;

  /* ───────── Surfaces ───────── */
  --color-canvas: #f4f6f9;
  --color-surface: #ffffff;
  --color-hairline: #d7dbe3;
  --color-navy: #1c273a;
  --color-slate: #2e3c52;
  --color-slate-light: #3d4f6c;
  --color-slate-edge: #4b6286;
  --color-code-field: #273244;

  /* ───────── Text ───────── */
  --color-ink: #161616;
  --color-ink-muted: #343434;
  --color-on-dark: #fafafa;
  --color-on-dark-muted: #b7bbc0;
  --color-arrow-disabled: #6b7284;

  /* ───────── Status badges ───────── */
  --color-badge-green: #85d69c;
  --color-badge-green-ink: #003d00;
  --color-badge-blue: #75cdff;
  --color-badge-blue-ink: #00337a;
  --color-badge-coral: #f5b9b2;
  --color-badge-coral-ink: #7a0000;
  --color-badge-cream: #fff9e6;
  --color-badge-cream-ink: #4d2500;

  /* ───────── Role aliases (no new colours) ───────── */
  --color-mute: var(--color-slate-edge);
  --color-danger: var(--color-badge-coral-ink);
  --color-danger-pale: var(--color-badge-coral);

  /* ───────── Utility keywords kept ───────── */
  --color-transparent: transparent;
  --color-current: currentColor;

  /* ───────── Fonts ───────── */
  --font-sans: "Inter Variable", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-display: "Space Grotesk Variable", "Inter Variable", system-ui, sans-serif;
  --font-mono: "Space Mono", ui-monospace, monospace;

  /* ───────── Type scale: app ───────── */
  --text-heading-lg: 2rem; /* 32px */
  --text-heading-lg--line-height: 1.3;
  --text-heading-lg--font-weight: 400;

  --text-heading-md: 1.5rem; /* 24px */
  --text-heading-md--line-height: 1.3;
  --text-heading-md--font-weight: 400;

  --text-menu-label: 1.25rem; /* 20px */
  --text-menu-label--line-height: 1.5;
  --text-menu-label--font-weight: 500;

  --text-body-lg: 1.125rem; /* 18px */
  --text-body-lg--line-height: 1.6;
  --text-body-lg--font-weight: 400;

  --text-body-strong: 1.125rem; /* 18px */
  --text-body-strong--line-height: 1.6;
  --text-body-strong--font-weight: 600;

  --text-button: 1.125rem; /* 18px */
  --text-button--line-height: 1.6;
  --text-button--font-weight: 500;

  --text-button-sm: 1rem; /* 16px */
  --text-button-sm--line-height: 1.25rem; /* 20px */
  --text-button-sm--font-weight: 500;

  --text-body: 1rem; /* 16px */
  --text-body--line-height: 1.5;
  --text-body--font-weight: 400;

  --text-nav-link: 0.9375rem; /* 15px */
  --text-nav-link--line-height: 1.5;
  --text-nav-link--font-weight: 400;

  --text-caption: 0.875rem; /* 14px */
  --text-caption--line-height: 1.6;
  --text-caption--font-weight: 400;

  --text-eyebrow: 0.875rem; /* 14px */
  --text-eyebrow--line-height: 1.6;
  --text-eyebrow--letter-spacing: 0.109375rem; /* 1.75px */
  --text-eyebrow--font-weight: 700;

  --text-code: 0.8125rem; /* 13px */
  --text-code--line-height: 1.625;
  --text-code--font-weight: 400;

  --text-micro: 0.75rem; /* 12px */
  --text-micro--line-height: 1.5;
  --text-micro--font-weight: 400;

  --text-badge: 0.625rem; /* 10px */
  --text-badge--line-height: 1.2;
  --text-badge--font-weight: 700;

  --text-status: 0.75rem; /* 12px, added */
  --text-status--line-height: 1.2;
  --text-status--font-weight: 700;

  /* ───────── Type scale: figures and month wordmark ───────── */
  --text-stat-phone: 2.5rem; /* 40px, added */
  --text-stat-phone--line-height: 1.2;
  --text-stat-phone--font-weight: 500;

  --text-stat: 3.5625rem; /* 57px */
  --text-stat--line-height: 1.3;
  --text-stat--font-weight: 500;

  --text-wordmark: 10.625rem; /* 170px */
  --text-wordmark--line-height: 1.12;
  --text-wordmark--font-weight: 700;

  /* ───────── Type scale: wide screens only ───────── */
  --text-heading-xl: 3.5625rem; /* 57px */
  --text-heading-xl--line-height: 1.3;
  --text-heading-xl--font-weight: 400;

  /* ───────── Font weights (only these) ───────── */
  --font-weight-regular: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;

  /* ───────── Radius ───────── */
  --radius-none: 0px;
  --radius-xs: 6px;
  --radius-sm: 8px;
  --radius-lg: 16px;
  --radius-full: 9999px;

  /* ───────── Depth ───────── */
  --shadow-none: 0 0 #0000;
  --shadow-float: 0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1);

  /* ───────── Breakpoints ───────── */
  --breakpoint-lg: 64rem; /* 1024px */
  --breakpoint-xl: 80rem; /* 1280px, added: room for the full gutters */
  --breakpoint-2xl: 96rem; /* 1536px */

  /* ───────── Layout ───────── */
  --container-phone: 30rem; /* 480px, added */
  --container-content: 82rem; /* 1312px */

  /* ───────── Motion (added) ───────── */
  --ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1);
  --duration-fast: 120ms;
  --duration-base: 200ms;
  --duration-slow: 300ms;
  --animate-fade-in: fade-in var(--duration-base) var(--ease-out-soft);
  --animate-fade-out: fade-out var(--duration-fast) var(--ease-out-soft) forwards;
  --animate-spin: spin 1s linear infinite;
  --animate-shimmer: shimmer 1600ms linear infinite alternate;

  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }
  @keyframes fade-out {
    to {
      opacity: 0;
    }
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
  @keyframes shimmer {
    from {
      opacity: 0.5;
    }
    to {
      opacity: 1;
    }
  }
}

/* Tailwind does not make named duration classes from this namespace. */
@utility duration-fast {
  transition-duration: var(--duration-fast);
}
@utility duration-base {
  transition-duration: var(--duration-base);
}
@utility duration-slow {
  transition-duration: var(--duration-slow);
}

@utility z-sticky {
  z-index: 10;
}
@utility z-add {
  z-index: 20;
}
@utility z-sheet {
  z-index: 40;
}
@utility z-dialog {
  z-index: 50;
}
@utility z-toast {
  z-index: 60;
}
```

Spacing uses Tailwind's default `--spacing: 0.25rem` multiplier. It matches the scale in `DESIGN.md`: `1` is 4 px (`xxs`), `2` is 8 (`xs`), `3` is 12 (`sm`), `4` is 16 (`md`), `6` is 24 (`lg`), `8` is 32 (`xl`), `12` is 48 (`xxl`), `16` is 64 (`gutter`), `28` is 112 (`section`). Do not redefine `--spacing`.

---

## shadcn Alias Layer

shadcn/ui components use semantic classes such as `bg-background`, `text-muted-foreground`, `border-input`. These must resolve to ListBud tokens. The alias layer maps them once.

```css
/* packages/ui/src/styles/shadcn.css */

@theme inline {
  --color-background: var(--color-canvas);
  --color-foreground: var(--color-ink);

  --color-card: var(--color-surface);
  --color-card-foreground: var(--color-ink);

  --color-popover: var(--color-surface);
  --color-popover-foreground: var(--color-ink);

  /* shadcn primary shares the mint action token. */
  --color-primary-foreground: var(--color-on-primary);

  --color-secondary: var(--color-slate);
  --color-secondary-foreground: var(--color-surface);

  --color-muted: var(--color-canvas);
  --color-muted-foreground: var(--color-mute);

  /* shadcn "accent" is the hover and selected fill in menus and lists. */
  --color-accent: var(--color-canvas);
  --color-accent-foreground: var(--color-ink);

  --color-destructive: var(--color-danger);
  --color-destructive-foreground: var(--color-surface);

  --color-border: var(--color-hairline);
  --color-input: var(--color-slate-edge);
  --color-ring: var(--color-ink);

  --color-chart-1: var(--color-accent-blue);
  --color-chart-2: var(--color-navy);
  --color-chart-3: var(--color-slate-edge);

  --radius: var(--radius-lg);
}
```

After generating any shadcn component, review its classes: pill buttons, 16 px cards, 8 px inputs, no card shadow, weight 400 headings. Record the final classes in `ui-registry.md`.

---

## fonts.css and base.css

The three families in `DESIGN.md` are free under the SIL Open Font License. They come from Fontsource packages and are bundled with the app, so text looks the same offline.

**The ₱ sign is in the `latin-ext` file, not in `latin`.** This was checked in the font files. Leave out `latin-ext` and every amount shows a ₱ from a different font.

```css
/* packages/ui/src/styles/fonts.css */
/* Two subsets per family. latin-ext is required: it holds the ₱ sign (U+20B1). */
@font-face {
  font-family: "Inter Variable";
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url("@fontsource-variable/inter/files/inter-latin-wght-normal.woff2") format("woff2");
  unicode-range:
    U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2122, U+2191, U+2193, U+2212;
}
@font-face {
  font-family: "Inter Variable";
  font-style: normal;
  font-weight: 100 900;
  font-display: swap;
  src: url("@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2") format("woff2");
  unicode-range: U+0100-02BA, U+1E00-1E9F, U+1EF2-1EFF, U+20A0-20AB, U+20AD-20C4;
}
@font-face {
  font-family: "Space Grotesk Variable";
  font-style: normal;
  font-weight: 300 700;
  font-display: swap;
  src: url("@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal.woff2") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+2212;
}
@font-face {
  font-family: "Space Grotesk Variable";
  font-style: normal;
  font-weight: 300 700;
  font-display: swap;
  src: url("@fontsource-variable/space-grotesk/files/space-grotesk-latin-ext-wght-normal.woff2") format("woff2");
  unicode-range: U+0100-02BA, U+1E00-1E9F, U+20A0-20AB, U+20AD-20C0;
}
@font-face {
  font-family: "Space Mono";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("@fontsource/space-mono/files/space-mono-latin-400-normal.woff2") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+2000-206F, U+2212;
}
@font-face {
  font-family: "Space Mono";
  font-style: normal;
  font-weight: 400;
  font-display: swap;
  src: url("@fontsource/space-mono/files/space-mono-latin-ext-400-normal.woff2") format("woff2");
  unicode-range: U+0100-02BA, U+1E00-1E9F, U+20A0-20AB, U+20AD-20C0;
}
```

```css
/* packages/ui/src/styles/base.css */
/* biome-ignore-all lint/complexity/noImportantStyles: The reduced-motion setting must win over every utility. */
@layer base {
  :root {
    --safe-top: env(safe-area-inset-top, 0px);
    --safe-bottom: env(safe-area-inset-bottom, 0px);
    --text-scale: 1;
    color-scheme: light;
  }

  html {
    font-size: calc(100% * var(--text-scale));
    -webkit-text-size-adjust: 100%;
    -webkit-font-smoothing: antialiased;
  }

  :root[data-text-scale="large"] {
    --text-scale: 1.15;
  }

  body {
    @apply bg-canvas font-sans text-body text-ink-muted;
    margin: 0;
    min-height: 100dvh;
    font-synthesis: none;
    overscroll-behavior: none;
    -webkit-tap-highlight-color: transparent;
  }

  h1,
  h2,
  h3 {
    @apply text-ink;
    text-wrap: balance;
  }

  /* Every icon has the same line weight. */
  .lucide {
    stroke-width: 1.75;
  }

  ::selection {
    @apply bg-badge-blue text-badge-blue-ink;
  }

  :focus-visible {
    outline: 2px solid var(--color-ink);
    outline-offset: 2px;
  }

  /* Navy and slate panels, the sidebar and the receipt viewer carry .on-dark. */
  .on-dark :focus-visible {
    outline-color: var(--color-primary-glow);
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 1ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 1ms !important;
      scroll-behavior: auto !important;
    }
  }

  :root[data-reduced-motion="true"] *,
  :root[data-reduced-motion="true"] *::before,
  :root[data-reduced-motion="true"] *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
    scroll-behavior: auto !important;
  }
}

/* Every amount, date and count that can change or sits in a column. */
@utility tabular {
  font-variant-numeric: tabular-nums;
}
```

The in-app "Reduce motion" setting adds `data-reduced-motion="true"` on `<html>`. The "Larger text" setting adds `data-text-scale="large"`.

---

## App Wiring (monorepo)

`globals.css` imports the other style files and holds the recipes that are used in many places.

```css
/* packages/ui/src/styles/globals.css */
@import "./fonts.css";
@import "./tokens.css";
@import "./shadcn.css";
@import "./base.css";

@layer components {
  .hl-button-primary,
  .hl-button-primary-on-dark,
  .hl-button-slate,
  .hl-button-slate-on-dark,
  .hl-button-danger {
    @apply inline-flex min-h-12 items-center justify-center gap-2 rounded-full border px-6 py-2 text-center transition-transform duration-fast active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40;
  }
  .hl-button-primary {
    @apply border-primary-edge bg-primary text-button text-on-primary hover:bg-primary-glow;
  }
  .hl-button-primary-on-dark {
    @apply border-primary-glow bg-primary text-button text-on-primary hover:bg-primary-glow;
  }
  .hl-button-slate {
    @apply border-ink bg-slate text-body-lg text-surface hover:bg-slate-light;
  }
  .hl-button-slate-on-dark {
    @apply border-slate-edge bg-slate text-body-lg text-surface hover:bg-slate-light;
  }
  .hl-button-danger {
    @apply border-danger bg-surface text-button text-danger hover:bg-danger-pale;
  }

  .hl-card {
    @apply rounded-lg bg-surface p-4 lg:p-6;
  }

  /* The one navy card with the blue glow. Used by NextDueCard only. */
  .hl-next-due {
    @apply rounded-lg bg-navy p-6 text-on-dark;
    background-image: radial-gradient(circle at 100% 0%, var(--color-accent-blue), transparent 50%);
  }

  .hl-month-wordmark {
    @apply overflow-hidden whitespace-nowrap font-display text-wordmark lowercase text-ink;
    margin-inline-start: -0.06em; /* sits hard against the left edge */
  }
}
```

Tailwind v4 only scans the app's own folder by default. Workspace packages that contain class names must be declared with `@source`.

```css
/* apps/web/src/app.css */
@import "tailwindcss" source(".");
@import "@listbud/ui/styles";

@source "../../../packages/ui/src";
```

`@listbud/ui/styles` is exported from `packages/ui/package.json`:

```json
{
  "name": "@listbud/ui",
  "exports": {
    ".": "./src/index.ts",
    "./styles": "./src/styles/globals.css",
    "./tokens": "./src/tokens.ts",
    "./lib/cn": "./src/lib/cn.ts"
  }
}
```

---

## tokens.ts and cn.ts: Tokens in TypeScript

Charts need colour values in JavaScript. They read the CSS variables at runtime, so there is still one source of truth.

```ts
// packages/ui/src/tokens.ts
import type { BillStatus } from "@listbud/domain";

export type TokenName = `--color-${string}`;

/** Read at the moment of use, so a changed style never leaves a stale colour in a chart. */
export function readToken(name: TokenName): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export const statusTokens = {
  paid: { badge: "border-badge-green-ink/30 bg-badge-green text-badge-green-ink", icon: "circle-check" },
  upcoming: { badge: "border-badge-blue-ink/30 bg-badge-blue text-badge-blue-ink", icon: "calendar" },
  "due-soon": { badge: "border-badge-cream-ink/30 bg-badge-cream text-badge-cream-ink", icon: "clock" },
  overdue: { badge: "border-badge-coral-ink/30 bg-badge-coral text-badge-coral-ink", icon: "triangle-alert" },
} as const satisfies Record<BillStatus, { badge: string; icon: string }>;

export const chartTokens = {
  current: "--color-accent-blue",
  past: "--color-navy",
  compare: "--color-slate-edge",
  grid: "--color-hairline",
  label: "--color-mute",
} as const satisfies Record<string, TokenName>;
```

```ts
// packages/ui/src/lib/cn.ts
import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Without this, tailwind-merge takes text-body for a colour and drops it when text-ink follows.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "heading-xl",
        "heading-lg",
        "heading-md",
        "menu-label",
        "body-lg",
        "body-strong",
        "body",
        "button",
        "button-sm",
        "nav-link",
        "caption",
        "eyebrow",
        "code",
        "micro",
        "badge",
        "status",
        "stat",
        "stat-phone",
        "wordmark",
      ],
      radius: ["xs", "sm", "lg", "full"],
      shadow: ["float"],
    },
  },
});

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
```

---

## Colour Usage Guide

### Page layout

| Element | Class |
|---|---|
| Page background | `bg-canvas` |
| Card, list, sheet, dialog, header on scroll | `bg-surface` |
| Icon tile inside a card | `bg-canvas` |
| Divider inside a card | `divide-hairline` or `border-hairline` (1 px) |
| Most urgent bill on Home | `hl-next-due` (navy with the blue glow) |
| Sidebar on wide screens | `bg-navy` |
| Receipt review and viewer | `bg-navy` |
| Skeleton block | `bg-hairline` with `animate-shimmer` |

### Text

| Element | Class | Contrast |
|---|---|---|
| Headings, names, amounts | `text-ink` | 16 to 1 or more |
| Paragraphs, form values | `text-ink-muted` | 11.5 on canvas |
| Dates, helper text, placeholders | `text-mute` | 5.7 on canvas, 6.2 on white |
| Text on navy, slate or code-field | `text-on-dark` | 14.4 on navy |
| Quiet text on navy | `text-on-dark-muted` | 7.8 on navy |
| Error text | `text-danger` | 11.5 on white |
| Label on the mint button | `text-on-primary` | 4.8 |

`arrow-green` and `primary` are never used for text on a light background. Their contrast on white is 2.8 and 1.8. They are for arrows and fills.

### Call to action

| Element | Class |
|---|---|
| The screen's one main action, on canvas or white | `hl-button-primary` |
| The main action on navy or slate | `hl-button-primary-on-dark` |
| Second action on canvas or white | `hl-button-slate` |
| Second action on navy | `hl-button-slate-on-dark` |
| Delete, remove, sign out | `hl-button-danger` |
| Text action with an arrow | `text-button text-ink-muted` with a `text-arrow-green` arrow |
| Selected filter | `bg-navy text-surface` |
| Focus | 2 px `ink` outline, `primary-glow` inside `.on-dark` |

### Bill status

| Status | Badge | Icon | Meaning in words |
|---|---|---|---|
| `paid` | `badge-green` with `badge-green-ink` | `circle-check` | "Paid" |
| `upcoming` | `badge-blue` with `badge-blue-ink` | `calendar` | "Upcoming" |
| `due-soon` | `badge-cream` with `badge-cream-ink` | `clock` | "Due soon" |
| `overdue` | `badge-coral` with `badge-coral-ink` | `triangle-alert` | "Overdue" |

### State (not bill status)

| State | Treatment |
|---|---|
| Offline | `cloud-off` icon and "Offline" in `text-caption text-mute` in the header. Not a warning; offline is normal |
| Changes waiting | "3 changes waiting" in `text-caption text-mute` on Settings and Sync |
| Syncing | `refresh-cw` icon turning, only while a run is active |
| Sync problem | `text-danger` with an icon and "See what happened" |
| Sample data | `text-badge` label in `badge-blue` |
| Budget nearly used | Words in `text-ink`, bar in `bg-slate` |
| Budget passed | Words and bar in `danger` |

### Blue rules

`DESIGN.md` keeps `accent-blue` out of buttons and links. ListBud does the same.

| Allowed | Where |
|---|---|
| Glow in the corner of `hl-next-due` | Home, once |
| The current month in the step chart | Home, Reports, Category trend |
| The current line in a trend | Bill detail, Category trend |

Never put `accent-blue` marks on navy. The contrast is 2.7 to 1. On navy, use `badge-blue` or `primary`.

### Navy surfaces

| Element | Class |
|---|---|
| Panel | `on-dark bg-navy text-on-dark` |
| Raised control | `bg-slate border border-slate-edge` |
| Text field on navy | `bg-code-field border border-slate-edge rounded-sm text-on-dark` |
| Icon button | `size-12 rounded-full text-on-dark` |
| Arrow | `text-primary` |

### Data visualisation

| Element | Token |
|---|---|
| Current month or period | `--color-accent-blue` |
| Earlier months | `--color-navy` |
| Comparison line | `--color-slate-edge`, 2 px, dashed |
| Category bars | `--color-navy` on a `--color-hairline` track |
| Budget limit line | `--color-ink`, 1 px |
| Grid | `--color-hairline`, 1 px, horizontal only |
| Labels | `text-micro text-mute tabular` |

Categories do not get their own colours. Sixteen colours cannot be told apart, and the names and amounts already say which is which.

---

## Typography Utilities

| Element | Classes | Font |
|---|---|---|
| Screen title | `text-heading-lg text-ink` | Inter 400, 32 px |
| Section title, card title | `text-heading-md text-ink` | Inter 400, 24 px |
| Household name in the header, sheet title | `text-menu-label text-ink` | Inter 500, 20 px |
| Title in a compact top bar | `text-body-strong text-ink` | Inter 600, 18 px |
| Lead text | `text-body-lg text-ink-muted` | Inter 400, 18 px |
| Body | `text-body text-ink-muted` | Inter 400, 16 px |
| Row title | `text-body font-medium text-ink` | Inter 500, 16 px |
| Row amount | `text-body font-medium text-ink tabular` | Inter 500, 16 px |
| Date, helper text | `text-caption text-mute` | Inter 400, 14 px |
| Form label | `text-caption font-medium text-ink` | Inter 500, 14 px |
| Tab label, chart label | `text-micro` | Inter 400, 12 px |
| Status badge | `text-status` | Inter 700, 12 px |
| Decorative label | `text-badge` | Inter 700, 10 px |
| Table column heading, sidebar group | `text-eyebrow uppercase text-mute` | Inter 700, 14 px, tracked |
| Main button | `text-button` | Inter 500, 18 px |
| The one large amount on a screen | `font-display text-stat-phone tabular` | Space Grotesk 500, 40 px |
| The same amount on a wide screen | `font-display text-stat tabular` | Space Grotesk 500, 57 px |
| Page title on a wide screen | `text-heading-xl text-ink` | Inter 400, 57 px |
| Month wordmark | `hl-month-wordmark` | Space Grotesk 700, 170 px |
| Reference number, invite code, sync ID | `font-mono text-code` | Space Mono 400, 13 px |

Large Inter headings stay at weight 400. Size makes the hierarchy, not boldness.

### Larger text setting

When "Larger text" is on, `data-text-scale="large"` makes the root font size 115 percent. This works because every `--text-*` size is written in `rem`. Never write a text token in `px`, and never set a fixed height on something that holds text.

---

## Spacing

| Token | Value | Usage |
|---|---|---|
| `gap-1` / `p-1` | 4 px | Icon to label inside badges |
| `gap-2` / `p-2` | 8 px | Chips, button icon gap |
| `gap-3` / `p-3` | 12 px | Heading to its list, icon to text in a row |
| `gap-4` / `p-4` | 16 px | Screen side padding, card padding, form fields |
| `gap-6` / `p-6` | 24 px | Padding in the navy card and in cards on wide screens |
| `gap-8` / `p-8` | 32 px | Between sections on a phone |
| `gap-12` / `p-12` | 48 px | Between sections on a wide screen, empty state padding |
| `p-16` | 64 px | Side gutter on wide screens |
| `px-6 py-2` | 24 / 8 px | Buttons |
| `px-2` | 8 px | Badges |
| `px-4 py-2` | 16 / 8 px | Chips |

Space above a heading is larger than the space below it: 32 px above, 12 px below.

### Layout constants (`packages/ui/src/lib/layout.ts`)

| Constant | Value |
|---|---|
| `TAB_BAR_HEIGHT` | 64 |
| `HEADER_HEIGHT` | 56 |
| `MIN_TOUCH_PX` | 48 |
| `SCROLL_END_PADDING` | 160 |
| `SIDEBAR_WIDTH` | 248 |
| `SIDE_PANEL_WIDTH` | 400 |
| `CONTENT_MAX_WIDTH` | 1312 |

---

## Radius

| Class | Value | Use |
|---|---|---|
| `rounded-none` | 0 | Full-width bands, joints inside the step chart |
| `rounded-xs` | 6 px | Thumbnails in rows, table cells with focus |
| `rounded-sm` | 8 px | Inputs, icon tiles, sidebar rows, outer corners of the step chart |
| `rounded-lg` | 16 px | Cards, lists, sheets (top corners), dialogs, photos |
| `rounded-full` | 9999 px | Buttons, badges, chips, active tab, avatar |

---

## Elevation

| Class | Use |
|---|---|
| none (default) | Cards, lists, tiles, tab bar |
| `border border-hairline` | Header on scroll, tab bar top edge, table edge |
| `border border-slate-edge` | Inputs, controls on navy |
| `shadow-float` | Bottom sheets, dialogs, menus, toasts, the Add button |

A card is white on canvas. That difference is the depth. Never put a shadow on a card, and never use a border and a shadow together on one element, except the Add button, whose border belongs to the button.

---

## Z-Index Scale

| Layer | Value | Elements |
|---|---|---|
| Base content | 0 | Screens |
| `z-sticky` | 10 | Header, tab bar, action band |
| `z-add` | 20 | Add button |
| `z-sheet` | 40 | Bottom sheets, side panel |
| `z-dialog` | 50 | Dialogs |
| `z-toast` | 60 | Toasts |

---

## Motion Tokens

| Token | Value | Use |
|---|---|---|
| `duration-fast` | 120 ms | Button press, chip selection |
| `duration-base` | 200 ms | Status change, tab change, list row added |
| `duration-slow` | 300 ms | Sheet, side panel |
| `ease-out-soft` | cubic-bezier(0.22, 1, 0.36, 1) | Everything that enters |

There is no page-load animation and no bounce. The one authored moment is a bill being paid: the badge changes, the row moves to the end of its list, and the month total counts to its new value in 300 ms.

---

## Component Tokens

Exact class recipes. The `ui-registry.md` entry for each component must match these.

### Buttons

```
Primary:       hl-button-primary
On navy:       hl-button-primary-on-dark
Slate:         hl-button-slate
Slate on navy: hl-button-slate-on-dark
Danger:        hl-button-danger
Full width:    add w-full in action bands and sheets
Small:         min-h-12 px-4 text-button-sm (inside rows and the wide top row)
Loading:       LoaderCircle size-5 animate-spin, in place of the icon
Text link:     inline-flex min-h-12 items-center gap-2 text-button text-ink-muted; arrow size-5 text-arrow-green
Icon:          grid size-12 place-items-center rounded-full text-ink; icon size-6
Icon on navy:  grid size-12 place-items-center rounded-full text-on-dark
Add:           hl-button-primary z-add fixed right-4 shadow-float; bottom-[calc(var(--safe-bottom)+80px)]
```

### Inputs

```
Text input:    w-full min-h-12 rounded-sm border border-slate-edge bg-surface px-3 py-2 text-body text-ink
               placeholder:text-mute aria-invalid:border-danger
Label:         mb-1 block text-caption font-medium text-ink
Helper:        mt-1 text-caption text-mute
Error:         mt-1 flex items-center gap-1 text-caption text-danger
Amount input:  w-full border-0 bg-transparent font-display text-stat-phone tabular text-ink
Search:        w-full min-h-12 rounded-full border border-slate-edge bg-surface pl-11 pr-4 text-body
Chip:          inline-flex min-h-12 items-center gap-2 rounded-full border border-slate-edge bg-surface px-4 text-body text-ink
Chip on:       border-navy bg-navy text-surface
Segmented:     flex gap-1 rounded-full bg-slate p-1
Segment:       min-h-12 flex-1 rounded-full px-4 text-button-sm text-surface
Segment on:    bg-surface text-ink
```

### Cards and lists

```
Card:          hl-card
Next due:      hl-next-due on-dark
List:          divide-y divide-hairline overflow-hidden rounded-lg bg-surface
Row:           flex min-h-16 items-center gap-3 px-4 py-3
Icon tile:     grid size-10 shrink-0 place-items-center rounded-sm bg-canvas text-ink-muted; icon size-5
Thumbnail:     size-10 shrink-0 rounded-xs object-cover
Row text:      min-w-0 flex-1
Row end:       grid justify-items-end gap-1
Day heading:   px-4 pt-6 pb-2 text-caption font-medium text-ink
```

### Badges

```
Status:        inline-flex min-h-6 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-status
               plus statusTokens[status].badge; icon size-3.5
Label:         inline-flex h-5 items-center rounded-full bg-badge-blue px-2 text-badge text-badge-blue-ink
```

### Navigation

```
Header:        flex min-h-14 items-center justify-between px-4 pt-[var(--safe-top)]
Tab bar:       z-sticky fixed inset-x-0 bottom-0 grid grid-cols-5 border-t border-hairline bg-surface pb-[var(--safe-bottom)]
Tab:           grid min-h-16 content-center justify-items-center gap-1 text-micro text-mute
Tab on:        font-semibold text-ink
Tab icon:      grid h-7 w-13 place-items-center rounded-full; on: bg-navy text-surface; icon size-5
Stack bar:     flex min-h-14 items-center gap-2 border-b border-hairline bg-surface px-2 pt-[var(--safe-top)]
Action band:   z-sticky sticky bottom-0 border-t border-hairline bg-surface p-4 pb-[calc(var(--safe-bottom)+16px)]
Sidebar:       on-dark flex w-62 flex-col gap-1 bg-navy p-4
Sidebar row:   flex min-h-12 items-center gap-3 rounded-sm px-3 text-body text-on-dark; on: bg-slate text-surface
```

### Charts

```
Step chart:    flex h-40 items-end overflow-hidden rounded-sm
Step:          flex-1 bg-navy; current: bg-accent-blue
Step labels:   mt-2 flex text-micro text-mute tabular; current: font-semibold text-ink
Track:         h-2 w-full overflow-hidden rounded-full bg-hairline
Track fill:    h-full rounded-full bg-navy; budget: bg-slate; over budget: bg-danger
```

### Ask

```
Ask field:     on-dark flex min-h-14 w-full items-center gap-3 rounded-sm border border-slate-edge bg-code-field px-4 text-left text-body text-on-dark
Question:      ml-auto max-w-[85%] rounded-lg bg-slate px-4 py-3 text-body text-surface
Answer:        max-w-[85%] text-body text-ink
Records:       List recipe, below the answer
Draft:         hl-card with a form and two buttons
Suggestion:    Chip recipe
```

### Photo surfaces

```
Screen:        on-dark min-h-dvh bg-navy text-on-dark
Photo:         mx-auto max-h-full rounded-lg object-contain
Control:       grid size-12 place-items-center rounded-full border border-slate-edge bg-slate text-on-dark
```

### Sheets, dialogs, toasts

```
Scrim:         fixed inset-0 bg-navy/60, on the same layer as its sheet or dialog
Sheet:         z-sheet rounded-t-lg bg-surface p-4 pb-[calc(var(--safe-bottom)+16px)] shadow-float
Dialog:        z-dialog w-full max-w-sm rounded-lg bg-surface p-6 shadow-float
Toast:         z-toast on-dark flex min-h-14 items-center gap-3 rounded-lg bg-navy px-4 py-1 font-sans text-body text-on-dark shadow-float;
               action: min-h-12 px-2 text-button-sm text-primary-glow
Menu, options: z-dialog rounded-sm bg-surface p-1 shadow-float; item: min-h-12 rounded-xs px-3 py-2, highlighted bg-canvas
Tooltip:       z-dialog rounded-xs bg-navy px-3 py-2 text-caption text-on-dark
Checkbox:      size-6 rounded-xs border border-slate-edge bg-surface; on: border-navy bg-navy text-surface
Switch:        h-8 w-13 rounded-full border border-slate-edge bg-surface, thumb size-6 bg-slate-edge; on: border-navy bg-navy, thumb bg-surface
Empty state:   grid justify-items-start gap-3 py-12 text-body text-ink-muted
```

---

## Chart Defaults (Recharts)

```ts
// packages/ui/src/components/charts/chartTheme.ts
export const chartTheme = {
  grid: { stroke: "--color-hairline", strokeWidth: 1, vertical: false },
  axis: { tick: { fontSize: 12, fill: "--color-mute" }, axisLine: false, tickLine: false },
  current: { stroke: "--color-accent-blue", strokeWidth: 2, dot: { r: 3 } },
  compare: { stroke: "--color-slate-edge", strokeWidth: 2, strokeDasharray: "4 4", dot: false },
} as const; // values are token names, resolved with readToken() inside the chart wrapper
```

---

## Invariants

- No hex values in any component, style or chart code outside `tokens.css`. Two exceptions, because they are read before any CSS loads: `theme_color` and `background_color` in the web manifest, and the Android status bar and splash colours. They repeat `navy` and `canvas`.
- No default Tailwind palette classes.
- Font weights 400, 500, 600 and 700 only. Large Inter headings use 400.
- Space Grotesk is for one large amount per screen and the month wordmark. Everything else is Inter.
- Space Mono is for codes and reference numbers only.
- `shadow-float` is the only shadow.
- No arbitrary values except the ones written in this file: safe-area `calc()` values and `max-w-[85%]`.
- Status colours only through `statusTokens` and `StatusBadge`.
- `accent-blue` never on a button, a link or a navy surface.
- Every amount uses `tabular`.
- A new token is added here with its reason, and recorded in `progress-tracker.md`.
