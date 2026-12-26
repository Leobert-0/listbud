import type { AppError, Result } from "@listbud/domain";
import type { ConnectionState } from "@listbud/sync";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogDescription,
  DialogTitle,
  ErrorNote,
  ListCard,
  ListRow,
  Skeleton,
} from "@listbud/ui";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ChevronRight, FileDown, FolderInput } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { FormError } from "@/layout/FormError";
import { PlainShell } from "@/layout/PlainShell";
import { queryKeys, unwrap } from "@/lib/queries";
import { useOpenConnection } from "@/lib/useAfterSignIn";
import { useExport } from "@/lib/useExport";
import { useToday } from "@/lib/useToday";
import { useCloud } from "@/providers/SyncProvider";

/** After signing in on a device that has records already. Nothing moves or goes away before the person says so. */
export function RecordsChoiceScreen() {
  const { t } = useTranslation(["welcome", "errors"]);
  const { connection } = useCloud();
  const open = useOpenConnection();
  const state = useQuery({
    queryKey: queryKeys.connection,
    queryFn: async () => unwrap(await connection.check()),
    gcTime: 0,
    retry: false,
  });
  const nothingToChoose = state.data?.kind === "ready" || state.data?.kind === "empty" ? state.data : null;
  // biome-ignore lint/correctness/useExhaustiveDependencies: Only a new answer opens something, not a new render.
  useEffect(() => {
    if (nothingToChoose) open(nothingToChoose);
  }, [nothingToChoose]);

  if (state.error) {
    return (
      <PlainShell actions={<NotNow />}>
        <h1 className="text-heading-lg">{t("records.title")}</h1>
        <ErrorNote message={t(state.error.messageKey)} onRetry={() => void state.refetch()} />
      </PlainShell>
    );
  }
  if (!state.data || nothingToChoose) {
    return (
      <PlainShell>
        <h1 className="text-heading-lg">{t("records.title")}</h1>
        <Skeleton shape="row" />
      </PlainShell>
    );
  }
  if (state.data.kind === "two") return <TwoHouseholds state={state.data} />;
  if (state.data.kind === "only-here") return <PutOnline mine={state.data.mine} />;
  if (state.data.kind === "not-yours") return <NotYours mine={state.data.mine} />;
  return null;
}

function NotNow() {
  const { t } = useTranslation("welcome");
  return (
    <Button variant="link" asChild>
      <Link to="/">{t("records.notNow")}</Link>
    </Button>
  );
}

/** Runs one step at a time and keeps why it failed. */
function useStep() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const run = async (step: () => Promise<Result<unknown>>) => {
    setBusy(true);
    const result = await step();
    setBusy(false);
    setError(result.ok ? null : result.error);
    return result.ok;
  };
  return { busy, error, run };
}

function PutOnline({ mine }: { mine: string }) {
  const { t } = useTranslation("welcome");
  const { connection } = useCloud();
  const open = useOpenConnection();
  const { busy, error, run } = useStep();
  const putOnline = async () => {
    if (await run(connection.putOnline)) open({ kind: "ready" });
  };
  return (
    <PlainShell
      actions={
        <>
          <Button variant="primary" className="w-full" loading={busy} onClick={() => void putOnline()}>
            {t("records.putOnline")}
          </Button>
          <Button variant="slate" className="w-full" asChild>
            <Link to="/sign-in/records" search={{ step: "join" }}>
              {t("setup.join")}
            </Link>
          </Button>
          <NotNow />
        </>
      }
    >
      <h1 className="wrap-anywhere text-heading-lg">{t("records.onlineTitle", { mine })}</h1>
      <p className="text-body-lg">{t("records.onlineHelp")}</p>
      <FormError error={error} />
    </PlainShell>
  );
}

function TwoHouseholds({ state }: { state: Extract<ConnectionState, { kind: "two" }> }) {
  const { t } = useTranslation("welcome");
  const { mine, theirs, canAdd } = state;
  const [adding, setAdding] = useState(false);
  const { connection } = useCloud();
  const open = useOpenConnection();
  const { busy, error, run } = useStep();
  const add = async () => {
    if (await run(connection.addRecords)) open({ kind: "ready" });
  };
  return (
    <PlainShell actions={<NotNow />}>
      <h1 className="wrap-anywhere text-heading-lg">{t("records.twoTitle", { mine })}</h1>
      <p className="wrap-anywhere text-body-lg">{t("records.twoHelp", { theirs })}</p>
      <ListCard label={t("records.twoTitle", { mine })}>
        {canAdd ? (
          <Choice
            icon={<FolderInput aria-hidden className="size-6 shrink-0 text-ink-muted" />}
            title={t("records.add", { theirs })}
            help={t("records.addHelp")}
            onPress={() => setAdding(true)}
          />
        ) : null}
        <BackupChoice mine={mine} then={t("records.open", { theirs })} />
      </ListCard>
      <Dialog open={adding} onOpenChange={(next) => !busy && setAdding(next)}>
        <DialogContent>
          <DialogTitle className="wrap-anywhere">{t("records.addAsk", { theirs })}</DialogTitle>
          <DialogDescription className="wrap-anywhere">{t("records.addAskHelp", { theirs })}</DialogDescription>
          <FormError error={error} />
          <DialogActions>
            <Button variant="slate" loading={busy} onClick={() => void add()}>
              {t("records.addAction")}
            </Button>
            <Button variant="link" className="justify-self-center" onClick={() => setAdding(false)}>
              {t("records.notNow")}
            </Button>
          </DialogActions>
        </DialogContent>
      </Dialog>
    </PlainShell>
  );
}

function NotYours({ mine }: { mine: string }) {
  const { t } = useTranslation("welcome");
  return (
    <PlainShell actions={<NotNow />}>
      <h1 className="wrap-anywhere text-heading-lg">{t("records.otherTitle", { mine })}</h1>
      <p className="text-body-lg">{t("records.otherHelp")}</p>
      <ListCard label={t("records.otherTitle", { mine })}>
        <BackupChoice mine={mine} then={t("records.startAgain")} />
      </ListCard>
    </PlainShell>
  );
}

function Choice({ icon, title, help, onPress }: { icon: ReactNode; title: string; help: string; onPress: () => void }) {
  return (
    <ListRow
      leading={icon}
      title={title}
      subtitle={help}
      trailing={<ChevronRight aria-hidden className="size-5 text-mute" />}
      onPress={onPress}
    />
  );
}

/** First the file, then the question, because closing the share sheet looks the same as saving. */
function BackupChoice({ mine, then }: { mine: string; then: string }) {
  const { t } = useTranslation("welcome");
  const { connection } = useCloud();
  const { backup } = useExport();
  const today = useToday();
  const open = useOpenConnection();
  const [asking, setAsking] = useState(false);
  const { busy, error, run } = useStep();
  const leave = () =>
    run(async () => {
      const state = await connection.leaveRecords();
      if (state.ok) open(state.data);
      return state;
    });
  return (
    <>
      <Choice
        icon={<FileDown aria-hidden className="size-6 shrink-0 text-ink-muted" />}
        title={t("records.backup")}
        help={t("records.backupHelp")}
        onPress={() => void backup(today).then(setAsking)}
      />
      <Dialog open={asking} onOpenChange={(next) => !busy && setAsking(next)}>
        <DialogContent>
          <DialogTitle>{t("records.leaveAsk")}</DialogTitle>
          <DialogDescription className="wrap-anywhere">{t("records.leaveHelp", { mine })}</DialogDescription>
          <FormError error={error} />
          <DialogActions>
            <Button variant="slate" loading={busy} onClick={() => void leave()}>
              {then}
            </Button>
            <Button variant="link" className="justify-self-center" onClick={() => setAsking(false)}>
              {t("records.notNow")}
            </Button>
          </DialogActions>
        </DialogContent>
      </Dialog>
    </>
  );
}
