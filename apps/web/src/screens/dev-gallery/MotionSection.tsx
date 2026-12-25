import { type BillStatus, formatPesos } from "@listbud/domain";
import { Button, cn, SlidePanel, Swap, statusTokens, useCountingAmount } from "@listbud/ui";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

const BEFORE = 1_842_000;
const AFTER = 2_087_075;

/** Press feedback is on every button, and the sheets are under Drawer. Each control here plays its change again. */
export function MotionSection() {
  const [paid, setPaid] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const total = useCountingAmount(paid ? AFTER : BEFORE);

  return (
    <>
      <div className="hl-card grid justify-items-start gap-3">
        <p aria-hidden className="font-display text-stat-phone text-ink tabular">
          {formatPesos(total)}
        </p>
        <p className="sr-only">{formatPesos(paid ? AFTER : BEFORE)}</p>
        <Swap id={paid ? "paid" : "overdue"}>
          <SampleBadge status={paid ? "paid" : "overdue"} />
        </Swap>
        <Button variant="slate" onClick={() => setPaid((value) => !value)}>
          {paid ? "Take the payment back" : "Pay this bill"}
        </Button>
      </div>
      <div className="grid justify-items-start gap-3">
        <Button variant="slate" aria-expanded={panelOpen} onClick={() => setPanelOpen((value) => !value)}>
          {panelOpen ? "Close side panel" : "Open side panel"}
        </Button>
        <div className="h-40 w-full overflow-hidden rounded-lg border border-hairline">
          <SlidePanel open={panelOpen} label="Side panel">
            <p className="p-4 text-body text-ink">The page beside it stays usable.</p>
          </SlidePanel>
        </div>
      </div>
    </>
  );
}

/** Until StatusBadge arrives with item 10. */
function SampleBadge({ status }: { status: Extract<BillStatus, "paid" | "overdue"> }) {
  const { t } = useTranslation("bills");
  const Icon = status === "paid" ? CircleCheck : TriangleAlert;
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
