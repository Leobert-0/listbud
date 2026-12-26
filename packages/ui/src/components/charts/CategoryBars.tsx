import type { Centavos } from "@listbud/domain";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn";
import { type CategoryIcon, CategoryTile } from "../category-tile/CategoryTile";
import { ListCard } from "../list/ListCard";
import { Money } from "../money/Money";
import { Track } from "./Track";

type Sum = { amount: Centavos /** Of everything, from 0 to 1. */; share: number };
type Props = {
  label: string;
  /** The largest first. */
  rows: readonly (Sum & { id: string; category: { name: string; icon: CategoryIcon } })[];
  /** Many small categories in one row, which cannot be opened. */
  smaller?: Sum | null;
  /** The one that is open in the side panel. */
  selectedId?: string | undefined;
  onSelect?: (id: string) => void;
};

const layout = "flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left";

/** Where the money went. A whole track is everything that was spent. */
export function CategoryBars({ label, rows, smaller, selectedId, onSelect }: Props) {
  const { t } = useTranslation("reports");
  return (
    <ListCard label={label}>
      {rows.map(({ id, category, ...sum }) => {
        const content = (
          <>
            <CategoryTile category={category} />
            <Bar {...sum} name={category.name} />
          </>
        );
        return (
          <li key={id}>
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(id)}
                aria-current={id === selectedId || undefined}
                className={cn(
                  layout,
                  "transition-colors duration-fast hover:bg-canvas focus-visible:-outline-offset-2 active:bg-canvas",
                  id === selectedId && "bg-canvas",
                )}
              >
                {content}
              </button>
            ) : (
              <div className={layout}>{content}</div>
            )}
          </li>
        );
      })}
      {smaller ? (
        <li className={layout}>
          <span className="size-10 shrink-0" />
          <Bar {...smaller} name={t("smaller")} />
        </li>
      ) : null}
    </ListCard>
  );
}

function Bar({ name, amount, share }: Sum & { name: ReactNode }) {
  const { t } = useTranslation("reports");
  const percent = Math.round(share * 100);
  return (
    <span className="grid min-w-0 flex-1 gap-1">
      <span className="flex flex-wrap justify-between gap-x-3">
        <span className="wrap-anywhere text-body font-medium text-ink">{name}</span>
        <span className="ml-auto">
          <Money size="row" amount={amount} />
        </span>
      </span>
      {/* The words have one width in every row, or the bars could not be compared. */}
      <span className="flex items-center gap-3">
        <Track share={share} />
        <span className="w-20 shrink-0 text-right text-caption text-mute tabular">
          {percent === 0 ? t("share.small") : t("share.percent", { percent })}
        </span>
      </span>
    </span>
  );
}
