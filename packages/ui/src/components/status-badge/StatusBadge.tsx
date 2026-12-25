import type { BillStatus } from "@listbud/domain";
import { Calendar, CircleCheck, Clock, type LucideIcon, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn";
import { statusTokens } from "../../tokens";

const icons = {
  paid: CircleCheck,
  upcoming: Calendar,
  "due-soon": Clock,
  overdue: TriangleAlert,
} as const satisfies Record<BillStatus, LucideIcon>;

/** The only way to show a bill status: icon, word and colour together. Wrap it in Swap where it can change. */
export function StatusBadge({ status }: { status: BillStatus }) {
  const { t } = useTranslation("bills");
  const Icon = icons[status];
  return (
    <span
      className={cn(
        "inline-flex min-h-6 items-center gap-1 whitespace-nowrap rounded-full border px-2 text-status",
        statusTokens[status].badge,
      )}
    >
      <Icon aria-hidden className="size-3.5" />
      {t(`status.${status}`)}
    </span>
  );
}
