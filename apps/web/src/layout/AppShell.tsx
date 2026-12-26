import { Button, InitialsAvatar } from "@listbud/ui";
import { Link, useSearch } from "@tanstack/react-router";
import { MessageSquareText } from "lucide-react";
import { type ReactNode, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useCurrentMember, useHousehold, useOverdueCount } from "@/lib/queries";
import { useToday } from "@/lib/useToday";
import { useAsk } from "@/providers/AskProvider";
import { useSession } from "@/stores/session";
import { AddButton } from "./AddButton";
import { TabBar } from "./TabBar";
import type { Tab } from "./tabs";

/** The five tab screens on a phone. The page itself scrolls, so the router can bring its position back. */
export function AppShell({ tab, children }: { tab: Tab; children: ReactNode }) {
  const { t } = useTranslation(["nav", "ask"]);
  const { setOpen: openAsk } = useAsk();
  const household = useHousehold();
  const member = useCurrentMember();
  const overdueCount = useOverdueCount(useToday());
  const search = useSearch({ strict: false });
  const keepTabSearch = useSession((state) => state.keepTabSearch);
  useEffect(() => keepTabSearch(tab.to, search), [keepTabSearch, tab.to, search]);
  const title = tab.name === "home" ? (household.data?.name ?? t("home")) : t(tab.name);

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="sticky top-0 z-sticky bg-canvas pt-[var(--safe-top)]">
        <div className="mx-auto flex min-h-14 max-w-phone items-center justify-between gap-2 px-4">
          <h1 className="min-w-0 truncate text-menu-label">{title}</h1>
          <div className="flex shrink-0 items-center">
            <Button variant="icon" aria-label={t("ask:title")} onClick={() => openAsk(true)}>
              <MessageSquareText aria-hidden />
            </Button>
            {member ? (
              <Link
                to="/settings"
                aria-label={t("openSettings", { name: member.displayName })}
                className="-mr-1.5 grid size-12 place-items-center rounded-full"
              >
                <InitialsAvatar name={member.displayName} />
              </Link>
            ) : null}
          </div>
        </div>
      </header>
      <main className="mx-auto grid max-w-phone gap-8 px-4 pt-4 pb-[calc(var(--safe-bottom)+160px)]">{children}</main>
      {member && member.role !== "viewer" ? <AddButton tab={tab} /> : null}
      <TabBar current={tab} overdueCount={overdueCount} />
    </div>
  );
}
