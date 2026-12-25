import type { TokenName } from "@listbud/ui";

type ColourSample = { token: TokenName; swatch: string };

/** Class names are written in full, because Tailwind only finds whole names. */
export const colourGroups: { title: string; colours: ColourSample[] }[] = [
  {
    title: "Brand and action",
    colours: [
      { token: "--color-primary", swatch: "bg-primary" },
      { token: "--color-on-primary", swatch: "bg-on-primary" },
      { token: "--color-primary-edge", swatch: "bg-primary-edge" },
      { token: "--color-primary-glow", swatch: "bg-primary-glow" },
      { token: "--color-arrow-green", swatch: "bg-arrow-green" },
      { token: "--color-accent-blue", swatch: "bg-accent-blue" },
    ],
  },
  {
    title: "Surfaces",
    colours: [
      { token: "--color-canvas", swatch: "bg-canvas" },
      { token: "--color-surface", swatch: "bg-surface" },
      { token: "--color-hairline", swatch: "bg-hairline" },
      { token: "--color-navy", swatch: "bg-navy" },
      { token: "--color-slate", swatch: "bg-slate" },
      { token: "--color-slate-light", swatch: "bg-slate-light" },
      { token: "--color-slate-edge", swatch: "bg-slate-edge" },
      { token: "--color-code-field", swatch: "bg-code-field" },
    ],
  },
  {
    title: "Text",
    colours: [
      { token: "--color-ink", swatch: "bg-ink" },
      { token: "--color-ink-muted", swatch: "bg-ink-muted" },
      { token: "--color-on-dark", swatch: "bg-on-dark" },
      { token: "--color-on-dark-muted", swatch: "bg-on-dark-muted" },
      { token: "--color-arrow-disabled", swatch: "bg-arrow-disabled" },
    ],
  },
  {
    title: "Status badges",
    colours: [
      { token: "--color-badge-green", swatch: "bg-badge-green" },
      { token: "--color-badge-green-ink", swatch: "bg-badge-green-ink" },
      { token: "--color-badge-blue", swatch: "bg-badge-blue" },
      { token: "--color-badge-blue-ink", swatch: "bg-badge-blue-ink" },
      { token: "--color-badge-coral", swatch: "bg-badge-coral" },
      { token: "--color-badge-coral-ink", swatch: "bg-badge-coral-ink" },
      { token: "--color-badge-cream", swatch: "bg-badge-cream" },
      { token: "--color-badge-cream-ink", swatch: "bg-badge-cream-ink" },
    ],
  },
  {
    title: "Role aliases",
    colours: [
      { token: "--color-mute", swatch: "bg-mute" },
      { token: "--color-danger", swatch: "bg-danger" },
      { token: "--color-danger-pale", swatch: "bg-danger-pale" },
    ],
  },
];

export const typeSamples: { name: string; className: string; text: string }[] = [
  { name: "heading-xl", className: "text-heading-xl", text: "Reports" },
  { name: "heading-lg", className: "text-heading-lg", text: "Bills" },
  { name: "heading-md", className: "text-heading-md", text: "Due this week" },
  { name: "menu-label", className: "text-menu-label", text: "Household name" },
  { name: "body-lg", className: "text-body-lg", text: "Everything due this month is paid." },
  { name: "body-strong", className: "text-body-strong", text: "Electricity" },
  { name: "button", className: "text-button", text: "Add a bill" },
  { name: "button-sm", className: "text-button-sm", text: "See all" },
  { name: "body", className: "text-body", text: "Kuryente, tubig at internet" },
  { name: "nav-link", className: "text-nav-link", text: "Settings" },
  { name: "caption", className: "text-caption", text: "Due 28 December" },
  { name: "eyebrow", className: "text-eyebrow uppercase", text: "Category" },
  { name: "code", className: "font-mono text-code", text: "REF 0042-7781" },
  { name: "micro", className: "text-micro", text: "Home" },
  { name: "status", className: "text-status", text: "Due soon" },
  { name: "badge", className: "text-badge", text: "Sample data" },
  { name: "stat-phone", className: "font-display text-stat-phone tabular", text: "₱12,450.75" },
  { name: "stat", className: "font-display text-stat tabular", text: "₱450.75" },
];

export const fontSamples: { name: string; className: string }[] = [
  { name: "Inter", className: "font-sans" },
  { name: "Space Grotesk", className: "font-display" },
  { name: "Space Mono", className: "font-mono" },
];

export const radiusSamples: { name: string; className: string }[] = [
  { name: "none, 0", className: "rounded-none" },
  { name: "xs, 6 px", className: "rounded-xs" },
  { name: "sm, 8 px", className: "rounded-sm" },
  { name: "lg, 16 px", className: "rounded-lg" },
  { name: "full", className: "rounded-full" },
];
