import { Button } from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useKeyboardOpen } from "@/lib/useKeyboardOpen";
import { AddSheet } from "./AddSheet";
import type { Tab } from "./tabs";

const LONG_PRESS_MS = 500;

/** Bills and Expenses open their own form at once. Everywhere else, and after a long press, a sheet asks. */
export function AddButton({ tab }: { tab: Tab }) {
  const { t } = useTranslation("nav");
  const navigate = useNavigate();
  const keyboardOpen = useKeyboardOpen();
  const [sheetOpen, setSheetOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wasLongPress = useRef(false);

  const startPress = () => {
    wasLongPress.current = false;
    timer.current = setTimeout(() => {
      wasLongPress.current = true;
      setSheetOpen(true);
    }, LONG_PRESS_MS);
  };
  const endPress = () => clearTimeout(timer.current);

  const press = () => {
    if (wasLongPress.current) {
      wasLongPress.current = false;
      return;
    }
    if (tab.to === "/bills") void navigate({ to: "/bills/new" });
    else if (tab.to === "/expenses") void navigate({ to: "/expenses/new" });
    else setSheetOpen(true);
  };

  return (
    <>
      {keyboardOpen ? null : (
        <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--safe-bottom)+80px)] z-add mx-auto flex max-w-phone justify-end px-4">
          <Button
            variant="primary"
            icon={<Plus aria-hidden className="size-5" />}
            onClick={press}
            onPointerDown={startPress}
            onPointerUp={endPress}
            onPointerLeave={endPress}
            onPointerCancel={endPress}
            // Android shows its own menu after a long press.
            onContextMenu={(event) => event.preventDefault()}
            className="pointer-events-auto touch-manipulation select-none shadow-float"
          >
            {t("add.action")}
          </Button>
        </div>
      )}
      <AddSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </>
  );
}
