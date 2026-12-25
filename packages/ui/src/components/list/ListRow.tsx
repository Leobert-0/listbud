import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

type Props = {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  /** An amount, a badge, or both. */
  trailing?: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
};

const layout = "flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left";

/** The whole row is the touch target. Long names wrap; the end of the row never shrinks. */
export function ListRow({ leading, title, subtitle, trailing, onPress, disabled = false }: Props) {
  const content = (
    <>
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block wrap-anywhere text-body font-medium text-ink">{title}</span>
        {subtitle ? <span className="block text-caption text-mute">{subtitle}</span> : null}
      </span>
      {trailing ? <span className="grid shrink-0 justify-items-end gap-1">{trailing}</span> : null}
    </>
  );
  return (
    <li>
      {onPress ? (
        <button
          type="button"
          onClick={onPress}
          disabled={disabled}
          className={cn(
            layout,
            "transition-colors duration-fast hover:bg-canvas focus-visible:-outline-offset-2 active:bg-canvas disabled:pointer-events-none disabled:opacity-40",
          )}
        >
          {content}
        </button>
      ) : (
        <div className={cn(layout, disabled && "opacity-40")}>{content}</div>
      )}
    </li>
  );
}
