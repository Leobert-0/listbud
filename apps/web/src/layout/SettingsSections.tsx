import { cn } from "@listbud/ui";
import { Link, useRouterState } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useCurrentMember, useHousehold } from "@/lib/queries";
import { useSyncWords } from "@/lib/useSyncWords";
import { useIsSample } from "@/providers/DataProvider";
import { useCloud } from "@/providers/SyncProvider";
import { useSession } from "@/stores/session";

/** W-07: the list on the left. On a phone these are the rows of Settings. */
export function SettingsSections({ isAskOpen }: { isAskOpen: boolean }) {
  const { t } = useTranslation(["settings", "reminders", "sync", "privacy"]);
  const pathname = useRouterState({ select: ({ location }) => location.pathname });
  const member = useCurrentMember();
  const canEdit = member !== undefined && member.role !== "viewer";
  const hasSync = useHasSync();
  const syncWords = useSyncWords();
  const sections = [
    { to: "/settings", name: t("general"), note: "" },
    ...(member ? [{ to: "/reminders", name: t("reminders:title"), note: "" }] : []),
    ...(canEdit
      ? [
          { to: "/categories", name: t("categories.title"), note: "" },
          { to: "/export", name: t("export.title"), note: "" },
        ]
      : []),
    ...(hasSync ? [{ to: "/sync", name: t("sync:title"), note: syncWords }] : []),
    { to: "/privacy", name: t("privacy:title"), note: "" },
  ] as const;
  return (
    <nav
      aria-label={t("title")}
      className={cn(
        "w-56 shrink-0 overflow-y-auto pt-2 pb-12 pl-5 xl:pl-13",
        // Three things beside each other need a large window. Settings in the sidebar leads back to it.
        isAskOpen && "@max-[66rem]/row:hidden",
      )}
    >
      <ul className="grid gap-1">
        {sections.map(({ to, name, note }) => {
          const isHere = pathname === to;
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={isHere ? "page" : undefined}
                className={cn(
                  "grid min-h-12 content-center rounded-sm px-3 py-2 text-body focus-visible:-outline-offset-2",
                  isHere ? "bg-surface font-medium text-ink" : "text-ink-muted hover:text-ink",
                )}
              >
                {name}
                {note ? <span className="text-caption text-mute">{note}</span> : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** Somebody is signed in, and the household is on the server. */
function useHasSync(): boolean {
  const { isAvailable } = useCloud();
  const isSample = useIsSample();
  const household = useHousehold();
  const isSignedIn = useSession(({ account }) => account !== null);
  return isAvailable && isSignedIn && (isSample || Boolean(household.data?.createdBy));
}
