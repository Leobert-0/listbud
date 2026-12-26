import { Button, Card, EmptyState, SectionHeading } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { StackShell } from "@/layout/StackShell";
import { useHousehold } from "@/lib/queries";
import { useConflicts, useSyncProgress } from "@/lib/syncQueries";
import { useIsSample } from "@/providers/DataProvider";
import { useCloud } from "@/providers/SyncProvider";
import { useSession } from "@/stores/session";
import { ConflictCard } from "./ConflictCard";
import { SyncLine } from "./SyncLine";
import { SyncProblems } from "./SyncProblems";
import { useRecordNames } from "./useRecordNames";

/** M-24 */
export function SyncScreen() {
  const { t } = useTranslation(["sync", "settings"]);
  const isSignedIn = useSession(({ account }) => account !== null);
  const isSample = useIsSample();
  const household = useHousehold();
  const content = () => {
    if (!isSignedIn) {
      return (
        <EmptyState
          message={t("state.signedOut")}
          action={
            <Button variant="primary" asChild>
              <Link to="/sign-in">{t("settings:account.signIn")}</Link>
            </Button>
          }
        />
      );
    }
    if (!isSample && household.data?.createdBy === null) {
      return (
        <EmptyState
          message={t("state.onlyHere")}
          action={
            <Button variant="primary" asChild>
              <Link to="/sign-in/records">{t("settings:account.putOnline")}</Link>
            </Button>
          }
        />
      );
    }
    return <Progress />;
  };
  return <StackShell title={t("title")}>{content()}</StackShell>;
}

function Progress() {
  const { t } = useTranslation("sync");
  const { sync } = useCloud();
  const progress = useSyncProgress();
  const conflicts = useConflicts().data ?? [];
  const names = useRecordNames();
  return (
    <>
      <Card className="grid justify-items-start gap-4">
        <SyncLine progress={progress} />
        <Button variant="primary" onClick={() => void sync.now()}>
          {t("now")}
        </Button>
      </Card>
      {conflicts.length > 0 && names ? (
        <section className="grid gap-3">
          <SectionHeading title={t("conflict.title")} />
          <p className="text-body text-ink-muted">{t("conflict.help")}</p>
          {conflicts.map((conflict) => (
            <ConflictCard key={conflict.id} conflict={conflict} names={names} />
          ))}
        </section>
      ) : null}
      {progress && progress.problems.length > 0 && names ? (
        <SyncProblems problems={progress.problems} names={names} />
      ) : null}
    </>
  );
}
