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
