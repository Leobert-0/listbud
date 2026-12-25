import { cn, readToken } from "@listbud/ui";
import type { ReactNode } from "react";
import { DisplaySettings } from "./DisplaySettings";
import { colourGroups, fontSamples, radiusSamples, typeSamples } from "./samples";

/** For developers only, so its text is not translated. Compare it with DESIGN.md. */
export function TokensScreen() {
  return (
    <main className="mx-auto grid max-w-content gap-8 px-4 pt-[calc(var(--safe-top)+16px)] pb-[calc(var(--safe-bottom)+32px)] lg:gap-12 lg:px-16">
      <header className="grid gap-4">
        <h1 className="text-heading-lg">Tokens</h1>
        <DisplaySettings />
      </header>
      <Section title="Peso sign">
        <ul className="hl-card grid gap-4">
          {fontSamples.map(({ name, className }) => (
            <li key={name}>
              <p data-font-sample={name} className={cn(className, "text-heading-md text-ink tabular")}>
                ₱1,234,567.89
              </p>
              <p className="text-caption text-mute">{name}</p>
            </li>
          ))}
        </ul>
      </Section>
      <Section title="Colours">
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {colourGroups.map(({ title, colours }) => (
            <div key={title} className="grid gap-3">
              <h3 className="text-body-strong">{title}</h3>
              <ul className="divide-y divide-hairline rounded-lg bg-surface">
                {colours.map(({ token, swatch }) => (
                  <li key={token} data-token={token} className="flex items-center gap-3 px-4 py-2">
                    <span className={cn("size-8 shrink-0 rounded-sm border border-hairline", swatch)} />
                    <span className="flex-1 text-body text-ink">{token.replace("--color-", "")}</span>
                    <span className="font-mono text-code text-mute">{readToken(token)}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
      <Section title="Type scale">
        <ul className="divide-y divide-hairline rounded-lg bg-surface">
          {typeSamples.map(({ name, className, text }) => (
            <li key={name} className="grid gap-1 px-4 py-3">
              <p data-type-sample={name} className={cn(className, "text-ink")}>
                {text}
              </p>
              <p className="text-caption text-mute">{name}</p>
            </li>
          ))}
        </ul>
        <p data-type-sample="wordmark" className="hl-month-wordmark">
          december
        </p>
      </Section>
      <Section title="Radius and shadow">
        <ul className="flex flex-wrap gap-4">
          {radiusSamples.map(({ name, className }) => (
            <li key={name} className="grid gap-2">
              <span className={cn("h-16 w-24 border border-slate-edge bg-surface", className)} />
              <span className="text-caption text-mute">{name}</span>
            </li>
          ))}
          <li className="grid gap-2">
            <span className="h-16 w-24 rounded-lg bg-surface shadow-float" />
            <span className="text-caption text-mute">shadow-float</span>
          </li>
        </ul>
      </Section>
      <Section title="On navy">
        <div className="on-dark grid gap-4 rounded-lg bg-navy p-6">
          <p className="text-body-lg text-on-dark">Main text on navy</p>
          <p className="text-body text-on-dark-muted">Second text on navy</p>
          <p className="rounded-sm border border-slate-edge bg-code-field px-4 py-3 text-body text-on-dark">
            Text field on navy
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="hl-button-primary-on-dark">
              Main action
            </button>
            <button type="button" className="hl-button-slate-on-dark">
              Second action
            </button>
          </div>
        </div>
        <div className="hl-next-due">
          <p className="text-body-lg">The next bill card, with its blue glow</p>
        </div>
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid min-w-0 gap-3">
      <h2 className="text-heading-md">{title}</h2>
      {children}
    </section>
  );
}
