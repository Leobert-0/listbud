import { Button, Money, SlidePanel, StatusBadge, Swap } from "@listbud/ui";
import { useState } from "react";

const BEFORE = 1_842_000;
const AFTER = 2_087_075;

/** Press feedback is on every button, and the sheets are under Drawer. Each control here plays its change again. */
export function MotionSection() {
  const [paid, setPaid] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);

  return (
    <>
      <div className="hl-card grid justify-items-start gap-3">
        <Money size="stat" amount={paid ? AFTER : BEFORE} />
        <Swap id={paid ? "paid" : "overdue"}>
          <StatusBadge status={paid ? "paid" : "overdue"} />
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
