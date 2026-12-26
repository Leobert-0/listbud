import { Button, cn } from "@listbud/ui";
import { useRouterState } from "@tanstack/react-router";
import { MessageSquareText } from "lucide-react";
import { type ComponentType, type ReactNode, type RefObject, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useCurrentMember } from "@/lib/queries";
import { useIsWide } from "@/lib/useIsWide";
import { useAsk } from "@/providers/AskProvider";
import { AskPanel } from "@/screens/ask/AskPanel";
import { BillsScreen } from "@/screens/bills/BillsScreen";
import { ExpensesScreen } from "@/screens/expenses/ExpensesScreen";
import { HomeScreen } from "@/screens/home/HomeScreen";
import { ReceiptsScreen } from "@/screens/receipts/ReceiptsScreen";
import { ReportsScreen } from "@/screens/reports/ReportsScreen";
import { AddMenu } from "./AddMenu";
import { type Place, placeOf } from "./place";
import { RoomContext, useMeasuredRoom } from "./room";
import { SettingsSections } from "./SettingsSections";
import { Sidebar } from "./Sidebar";
import { type Slot, SlotContext } from "./slot";
import type { Tab } from "./tabs";

/** The shell draws the list of a tab itself, so that it stays as it is while a record opens beside it. */
const lists: Record<Tab["name"], ComponentType> = {
  home: HomeScreen,
  bills: BillsScreen,
  expenses: ExpensesScreen,
  receipts: ReceiptsScreen,
  reports: ReportsScreen,
};

function slotOf(place: Place): Slot {
  if (place.kind === "record" || place.kind === "form") return place.kind;
  // A section of Settings says its name, because the top row says Settings.
  if (place.kind === "page") return place.page?.name === "settings" ? "page" : "top-page";
  return "screen";
}

/**
 * Below 1024 px this adds nothing. From there on: the sidebar, a top row, and the screen in the content or in the side
 * panel. `children` is the open route. It has the same place in both layouts, so turning a tablet keeps a form.
 */
export function SidebarShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation("nav");
  const isWide = useIsWide();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const place = placeOf(pathname);
  const wide = isWide && place.kind !== "full";
  const { isOpen } = useAsk();
  const isPanel = place.kind === "record" || place.kind === "form";
  const isAskOpen = wide && isOpen;
  const tab = wide && "tab" in place ? place.tab : null;
  const List = tab ? lists[tab.name] : null;
  const scroller = useRef<HTMLDivElement>(null);
  const listArea = useRef<HTMLDivElement>(null);
  const room = useMeasuredRoom(listArea, List && (isPanel || isAskOpen ? "beside" : "alone"));
  useFocusAfterPanel(listArea, isPanel && List !== null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another screen starts at its top
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [pathname]);

  return (
    <div className={wide ? "flex h-dvh bg-canvas pt-[var(--safe-top)]" : "contents"}>
      {wide ? (
        <div className="grid w-62 shrink-0">
          <Sidebar place={place} />
        </div>
      ) : null}
      <div className={wide ? "flex min-w-0 flex-1 flex-col" : "contents"}>
        {wide ? <TopRow place={place} /> : null}
        <div className={wide ? "@container/row flex min-h-0 flex-1" : "contents"}>
          {List && tab ? (
            // An open record is the main part of the page, and then this is the list beside it.
            // One element for both, because another one would build the list again.
            // biome-ignore lint/a11y/useAriaPropsSupportedByRole: both roles can have a label
            <div
              key={tab.name}
              role={isPanel ? "region" : "main"}
              aria-label={isPanel ? t(tab.name) : undefined}
              className={cn(
                "@container min-w-0 flex-1 overflow-y-auto pr-8 pb-12",
                GUTTER,
                // With larger text on a small window the two do not fit beside each other. Then the panel has the room.
                isPanel || isAskOpen ? "@max-[44rem]/row:hidden" : "xl:pr-16",
              )}
            >
              <div ref={listArea} className="grid max-w-content gap-8 pt-2">
                <RoomContext value={room}>
                  <List />
                </RoomContext>
              </div>
            </div>
          ) : wide && place.kind === "page" && place.page?.name === "settings" ? (
            <SettingsSections isAskOpen={isAskOpen} />
          ) : null}
          <div
            ref={scroller}
            className={cn(
              !wide && "contents",
              wide &&
                isPanel &&
                "w-100 shrink-0 overflow-y-auto border-hairline border-t border-l bg-canvas @max-[44rem]/row:w-full",
              wide && place.kind === "page" && "min-w-0 flex-1 overflow-y-auto",
              // One panel at a time. A record or a form that is behind Ask keeps what was typed.
              isAskOpen && (isPanel ? "hidden" : place.kind === "page" && "@max-[44rem]/row:hidden"),
            )}
          >
            <SlotContext value={wide ? slotOf(place) : "screen"}>
              {wide && place.kind === "tab" ? null : children}
            </SlotContext>
          </div>
          {wide ? (
            <div className="shrink-0 overflow-hidden has-[aside]:w-100 @max-[44rem]/row:has-[aside]:w-full">
              <AskPanel isOpen={isAskOpen} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** The keyboard goes on from the row or the tile whose record was open. */
function useFocusAfterPanel(list: RefObject<HTMLElement | null>, isOpen: boolean) {
  const wasOpen = useRef(isOpen);
  const last = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const remember = ({ target }: FocusEvent) => {
      if (target instanceof HTMLElement && list.current?.contains(target)) last.current = target;
    };
    document.addEventListener("focusin", remember);
    return () => document.removeEventListener("focusin", remember);
  }, [list]);
  useEffect(() => {
    const closed = wasOpen.current && !isOpen;
    wasOpen.current = isOpen;
    const { activeElement } = document;
    // Somebody who is already somewhere else stays there.
    if (!closed || (activeElement && activeElement !== document.body)) return;
    // A list with the rows of a phone is a table again a moment later.
    const frame = requestAnimationFrame(() => {
      const row = list.current?.querySelector<HTMLElement>("tbody tr[tabindex='0']");
      (last.current?.isConnected ? last.current : row)?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [list, isOpen]);
}

const GUTTER = "pl-8 xl:pl-16";

function TopRow({ place }: { place: Place }) {
  const { t } = useTranslation(["nav", "ask", "budgets", "household", "settings"]);
  const { isOpen: isAskOpen, setOpen: openAsk } = useAsk();
  const member = useCurrentMember();
  const askButton = useRef<HTMLButtonElement>(null);
  const wasAskOpen = useRef(isAskOpen);
  useEffect(() => {
    const { activeElement } = document;
    // Closed from inside, so the keyboard goes back to where it opened.
    const isLost = activeElement === document.body || activeElement?.closest("aside");
    if (wasAskOpen.current && !isAskOpen && isLost) askButton.current?.focus();
    wasAskOpen.current = isAskOpen;
  }, [isAskOpen]);
  const title = () => {
    if ("tab" in place) return t(place.tab.name);
    if (place.kind === "page" && place.page) return t(`${place.page.name}:title`);
    return t("ask:short");
  };
  return (
    <header
      className={cn("flex shrink-0 flex-wrap items-center justify-between gap-x-6 pt-6 pr-8 pb-4 xl:pr-16", GUTTER)}
    >
      <h1 className="text-heading-xl text-ink">{title()}</h1>
      <div className="flex gap-3">
        {place.kind === "page" && !place.page ? null : (
          <Button
            ref={askButton}
            variant="slate"
            icon={<MessageSquareText aria-hidden className="size-5" />}
            aria-label={t("ask:title")}
            aria-expanded={isAskOpen}
            onClick={() => openAsk(!isAskOpen)}
          >
            {t("ask:short")}
          </Button>
        )}
        {member && member.role !== "viewer" ? <AddMenu place={place} /> : null}
      </div>
    </header>
  );
}
