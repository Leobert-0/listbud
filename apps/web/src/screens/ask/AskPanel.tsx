import { Button, SlidePanel } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { X } from "lucide-react";
import type { KeyboardEvent } from "react";
import { useTranslation } from "react-i18next";
import { useAsk, useMayAskOnline } from "@/providers/AskProvider";
import { AskConversation } from "./AskConversation";
import { AskInput } from "./AskInput";

/** Ask in the wide layout. The page beside it stays, and can be used. */
export function AskPanel({ isOpen }: { isOpen: boolean }) {
  const { t } = useTranslation(["ask", "common"]);
  const { setOpen, turns } = useAsk();
  const mayAskOnline = useMayAskOnline();
  const closeWithEscape = (event: KeyboardEvent) => {
    if (event.key === "Escape" && !event.defaultPrevented) setOpen(false);
  };
  return (
    <SlidePanel open={isOpen} label={t("short")}>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: only listens to Escape from what is inside */}
      <div onKeyDown={closeWithEscape} className="flex h-full flex-col border-hairline border-t border-l bg-canvas">
        <div className="flex min-h-14 shrink-0 items-center gap-2 border-hairline border-b bg-surface px-2">
          <h2 className="min-w-0 flex-1 pl-2 text-body-strong">{t("short")}</h2>
          <Button variant="link" size="sm" className="shrink-0 px-2" asChild>
            <Link to="/ask">{t("fullScreen")}</Link>
          </Button>
          <Button variant="icon" aria-label={t("common:action.close")} onClick={() => setOpen(false)}>
            <X aria-hidden />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-6 pb-4">
          <AskConversation />
          {mayAskOnline && turns.length === 0 ? (
            <p className="mt-6 text-caption text-mute">{t("privacyOnline")}</p>
          ) : null}
        </div>
        <div className="shrink-0 border-hairline border-t bg-surface p-4">
          <AskInput autoFocus />
        </div>
      </div>
    </SlidePanel>
  );
}
