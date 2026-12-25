import type { LucideIcon } from "lucide-react";

type Props = { icon: LucideIcon; label: string; onPress: () => void; disabled?: boolean };

/** A round button on navy with its name below it. PhotoShell puts them in one row. */
export function PhotoControl({ icon: Icon, label, onPress, disabled = false }: Props) {
  return (
    <button
      type="button"
      onClick={onPress}
      disabled={disabled}
      className="grid min-w-16 justify-items-center gap-1 rounded-sm text-caption text-on-dark transition-opacity duration-fast disabled:pointer-events-none disabled:opacity-40"
    >
      <span className="grid size-12 place-items-center rounded-full border border-slate-edge bg-slate">
        <Icon aria-hidden className="size-6" />
      </span>
      {label}
    </button>
  );
}
