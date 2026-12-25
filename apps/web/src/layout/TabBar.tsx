import { cn, useReducedMotion } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useSession } from "@/stores/session";
import { type Tab, tabs } from "./tabs";

type Props = { current: Tab; overdueCount: number };

export function TabBar({ current, overdueCount }: Props) {
  const { t } = useTranslation(["nav", "bills"]);
  const reducedMotion = useReducedMotion();
  const tabSearch = useSession((state) => state.tabSearch);

  return (
    <nav
      aria-label={t("main")}
      className="fixed inset-x-0 bottom-0 z-sticky border-hairline border-t bg-surface pb-[var(--safe-bottom)]"
    >
      <div className="mx-auto grid max-w-phone grid-cols-5">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isCurrent = tab.to === current.to;
          const count = tab.name === "bills" ? overdueCount : 0;
          return (
            <Link
              key={tab.to}
              to={tab.to}
              search={tabSearch[tab.to] ?? {}}
              // Tabs replace each other, so Android back leaves the app and does not walk through every tab.
              replace
              aria-current={isCurrent ? "page" : undefined}
              onClick={(event) => {
                if (!isCurrent) return;
                event.preventDefault();
                window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
              }}
              className={cn(
                "grid min-h-16 content-center justify-items-center gap-1 text-micro focus-visible:-outline-offset-2",
                isCurrent ? "font-semibold text-ink" : "text-mute",
              )}
            >
              <span
                className={cn(
                  "relative grid h-7 w-13 place-items-center rounded-full transition-colors duration-base",
                  isCurrent && "bg-navy text-surface",
                )}
              >
                <Icon aria-hidden className="size-5" />
                {count > 0 ? (
                  <span
                    aria-hidden
                    className="absolute -top-1 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-badge-coral px-1 text-badge-coral-ink text-status tabular"
                  >
                    {count}
                  </span>
                ) : null}
              </span>
              {t(tab.name)}
              {count > 0 ? <span className="sr-only">{t("bills:overdueCount", { count })}</span> : null}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
