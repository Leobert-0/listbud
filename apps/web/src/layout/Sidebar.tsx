import { cn } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useHousehold, useOverdueCount } from "@/lib/queries";
import { useToday } from "@/lib/useToday";
import { useSession } from "@/stores/session";
import { type Page, type Place, pages } from "./place";
import { type Tab, tabs } from "./tabs";

/** The navigation from 1024 px. It takes the place of the tab bar and of the initials in the header. */
export function Sidebar({ place }: { place: Place }) {
  const { t } = useTranslation(["nav", "bills", "budgets", "household", "settings"]);
  const household = useHousehold();
  const overdueCount = useOverdueCount(useToday());
  const tabSearch = useSession((state) => state.tabSearch);
  const current = "tab" in place ? place.tab.to : place.kind === "page" ? place.page?.to : undefined;
  const isTop = place.kind === "tab" || (place.kind === "page" && place.isTop);
  const isHere = (to: string) => isTop && to === current;

  return (
    <nav aria-label={t("main")} className="on-dark flex flex-col gap-6 overflow-y-auto bg-navy p-4 text-on-dark">
      <p className="wrap-anywhere min-h-12 content-center px-3 text-body-strong text-on-dark">
        {household.data?.name ?? ""}
      </p>
      <div className="grid gap-6">
        <ul className="grid gap-1">
          {tabs.map(({ to, name, icon }) => (
            <Row
              key={to}
              to={to}
              search={tabSearch[to] ?? {}}
              icon={icon}
              isCurrent={to === current}
              isHere={isHere(to)}
              count={name === "bills" ? overdueCount : 0}
            >
              {t(name)}
            </Row>
          ))}
        </ul>
        <ul className="grid gap-1">
          {pages.map(({ to, name, icon }) => (
            <Row key={to} to={to} icon={icon} isCurrent={to === current} isHere={isHere(to)}>
              {t(`${name}:title`)}
            </Row>
          ))}
        </ul>
      </div>
    </nav>
  );
}

type RowProps = {
  to: Tab["to"] | Page["to"];
  search?: object;
  icon: LucideIcon;
  /** This part of the app is open. */
  isCurrent: boolean;
  /** This very page is open, and not a record or a page below it. */
  isHere: boolean;
  count?: number;
  children: ReactNode;
};

function Row({ to, search = {}, icon: Icon, isCurrent, isHere, count = 0, children }: RowProps) {
  const { t } = useTranslation("bills");
  return (
    <li>
      <Link
        to={to}
        search={search}
        aria-current={isHere ? "page" : isCurrent || undefined}
        className={cn(
          "flex min-h-12 items-center gap-3 rounded-sm px-3 py-2 text-body",
          isCurrent ? "bg-slate font-medium text-surface" : "text-on-dark-muted hover:text-on-dark",
        )}
      >
        <Icon aria-hidden className="size-5 shrink-0" />
        <span className="min-w-0 flex-1">{children}</span>
        {count > 0 ? (
          <>
            <span
              aria-hidden
              className="grid h-5 min-w-5 place-items-center rounded-full bg-badge-coral px-1 text-badge-coral-ink text-status tabular"
            >
              {count}
            </span>
            <span className="sr-only">{t("overdueCount", { count })}</span>
          </>
        ) : null}
      </Link>
    </li>
  );
}
