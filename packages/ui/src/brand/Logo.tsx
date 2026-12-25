import { cn } from "../lib/cn";

type Props = {
  /** mark is the two letters of the app icon, for small places. */
  variant?: "on-light" | "on-dark" | "mark";
  /** What screen readers say. */
  label: string;
};

/** The name set in Space Grotesk until the team supplies artwork. No symbol is invented. */
export function Logo({ variant = "on-light", label }: Props) {
  if (variant === "mark") {
    return (
      <span
        role="img"
        aria-label={label}
        className="grid size-10 select-none place-items-center rounded-sm bg-navy font-bold font-display text-menu-label text-surface"
      >
        lb
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={label}
      className={cn(
        "inline-block select-none font-bold font-display text-heading-lg leading-none",
        variant === "on-dark" ? "text-on-dark" : "text-ink",
      )}
    >
      listbud
    </span>
  );
}
