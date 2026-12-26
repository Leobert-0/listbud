import { Button, Drawer, DrawerBody, DrawerClose, DrawerContent, DrawerTitle } from "@listbud/ui";
import { Link, useRouterState } from "@tanstack/react-router";
import { X } from "lucide-react";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { hasAskPanel, placeOf } from "@/layout/place";
import { useIsWide } from "@/lib/useIsWide";
import { useAsk, useMayAskOnline } from "@/providers/AskProvider";
import { AskConversation } from "./AskConversation";
import { AskInput } from "./AskInput";

/** In the root layout, for any screen of a phone. It closes when a record of an answer opens. */
export function AskSheet() {
  const { t } = useTranslation(["ask", "common"]);
  const { isOpen, setOpen, turns } = useAsk();
  const mayAskOnline = useMayAskOnline();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isWide = useIsWide();
  // Beside the panel of the wide layout one can go through the lists. It leaves for a record, which needs its place.
  const mayStay = isWide && hasAskPanel(placeOf(pathname));
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again for each screen
  useEffect(() => {
    if (!mayStay) setOpen(false);
  }, [pathname, mayStay, setOpen]);
  return (
    <Drawer open={isOpen && !isWide} onOpenChange={setOpen}>
      {/* On the canvas, so the cards of an answer look the same as on M-21. */}
      <DrawerContent height="full" className="bg-canvas" aria-describedby={undefined}>
        <div className="-mr-3 mb-3 flex items-center">
          <DrawerTitle className="mb-0 min-w-0 flex-1">{t("short")}</DrawerTitle>
          <Button variant="link" size="sm" className="shrink-0 px-2" asChild>
            <Link to="/ask">{t("fullScreen")}</Link>
          </Button>
          {/* The conversation scrolls, so a swipe is not always there to close it. */}
          <DrawerClose asChild>
            <Button variant="icon" aria-label={t("common:action.close")}>
              <X aria-hidden />
            </Button>
          </DrawerClose>
        </div>
        <DrawerBody className="pb-4">
          <AskConversation />
          {mayAskOnline && turns.length === 0 ? (
            <p className="mt-6 text-caption text-mute">{t("privacyOnline")}</p>
          ) : null}
        </DrawerBody>
        <div className="-mx-4 border-hairline border-t px-4 pt-4">
          <AskInput autoFocus />
        </div>
      </DrawerContent>
    </Drawer>
  );
}
