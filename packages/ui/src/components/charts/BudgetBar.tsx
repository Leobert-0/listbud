import type { Centavos } from "@listbud/domain";
import { Trans, useTranslation } from "react-i18next";
import { cn } from "../../lib/cn";
import { Money } from "../money/Money";
import { Track } from "./Track";

type Props = {
  name: string;
  spent: Centavos;
  limit: Centavos;
  left: Centavos;
  over: Centavos;
  /** near is from 80 percent on. */
  state: "normal" | "near" | "over";
  onPress?: () => void;
};

const fills = { normal: "navy", near: "slate", over: "danger" } as const;
const words = { normal: "text-mute", near: "font-medium text-ink", over: "font-medium text-danger" } as const;
const layout = "grid min-h-16 w-full gap-2 px-4 py-3 text-left";

/** How much of a limit is used. The words say it, and the colour only supports them. A `<li>`. */
export function BudgetBar({ name, spent, limit, left, over, state, onPress }: Props) {
  const { t } = useTranslation("budgets");
  const isOver = state === "over";
  const content = (
    <>
      <span className="flex flex-wrap justify-between gap-x-3">
        <span className="wrap-anywhere text-body font-medium text-ink">{name}</span>
        <span className={cn("ml-auto text-body", words[state])}>
          <Trans
            t={t}
            i18nKey={isOver ? "use.over" : "use.left"}
            components={{ amount: <Money amount={isOver ? over : left} /> }}
          />
          {/* Without a pause, "1990 pesos over 7990 pesos" sounds like one amount. */}
          <span className="sr-only">,</span>
        </span>
      </span>
      <Track share={spent / limit} fill={fills[state]} />
      <span className="text-caption text-mute">
        <Trans
          t={t}
          i18nKey="use.spent"
          components={{ spent: <Money amount={spent} />, limit: <Money amount={limit} /> }}
        />
      </span>
    </>
  );
  return (
    <li>
      {onPress ? (
        <button
          type="button"
          onClick={onPress}
          className={cn(
            layout,
            "transition-colors duration-fast hover:bg-canvas focus-visible:-outline-offset-2 active:bg-canvas",
          )}
        >
          {content}
        </button>
      ) : (
        <div className={layout}>{content}</div>
      )}
    </li>
  );
}
