import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogDescription,
  DialogTitle,
  ListCard,
  SectionHeading,
  SettingRow,
  SwitchRow,
  toast,
} from "@listbud/ui";
import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useHousehold } from "@/lib/queries";
import { useConflicts, useSyncProgress } from "@/lib/syncQueries";
import { useIsSample } from "@/providers/DataProvider";
import { useCloud } from "@/providers/SyncProvider";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";

/** Who is signed in. Nothing at all in a build without a project. */
export function AccountSettings() {
  const { t } = useTranslation(["settings", "sync", "household"]);
  const navigate = useNavigate();
  const { isAvailable, sync } = useCloud();
  const { uploadOnWifiOnly, setUploadOnWifiOnly, askOnDeviceOnly, setAskOnDeviceOnly } = usePreferences();
  const isSample = useIsSample();
  const account = useSession((state) => state.account);
  const household = useHousehold();
  const [leaving, setLeaving] = useState(false);
  const status = useSyncWords();
  if (!isAvailable) return null;
  const isOnlyHere = !isSample && household.data?.createdBy === null;
  return (
    <section className="grid gap-3">
      <SectionHeading title={t("account.title")} />
      <ListCard label={t("account.title")}>
        <SettingRow label={t("household:title")} onPress={() => void navigate({ to: "/household" })} />
        {account ? (
          <>
            {isOnlyHere ? (
              <SettingRow label={t("account.putOnline")} onPress={() => void navigate({ to: "/sign-in/records" })} />
            ) : (
              <SettingRow label={t("sync:title")} value={status} onPress={() => void navigate({ to: "/sync" })} />
            )}
            <SwitchRow
              label={t("account.wifiOnly")}
              helper={t("account.wifiOnlyHelp")}
              checked={uploadOnWifiOnly}
              onChange={(wifiOnly) => {
                setUploadOnWifiOnly(wifiOnly);
                if (!wifiOnly) void sync.now();
              }}
            />
            <SwitchRow
              label={t("account.askHere")}
              helper={t("account.askHereHelp")}
              checked={askOnDeviceOnly}
              onChange={setAskOnDeviceOnly}
            />
            <SettingRow label={t("account.signOut")} onPress={() => setLeaving(true)} />
          </>
        ) : (
          <SettingRow label={t("account.signIn")} onPress={() => void navigate({ to: "/sign-in" })} />
        )}
      </ListCard>
      <p className="wrap-anywhere text-caption text-mute">
        {account ? t("account.signedInAs", { email: account.email }) : t("account.why")}
      </p>
      <SignOutDialog open={leaving} onClose={() => setLeaving(false)} />
    </section>
  );
}

/** What needs attention, or what waits. Nothing when all is well. */
function useSyncWords(): string {
  const { t } = useTranslation("sync");
  const conflicts = useConflicts().data?.length ?? 0;
  const progress = useSyncProgress();
  if (conflicts > 0) return t("short.compare", { count: conflicts });
  if (!progress) return "";
  if (progress.problems.length > 0) return t("short.problem");
  const count = progress.records + progress.photos;
  return count > 0 ? t("short.waiting", { count }) : "";
}

function SignOutDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation(["settings", "common", "errors"]);
  const { account } = useCloud();
  const [busy, setBusy] = useState(false);
  const signOut = async () => {
    setBusy(true);
    const result = await account.signOut();
    setBusy(false);
    if (!result.ok) toast.error(t(result.error.messageKey));
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent>
        <DialogTitle>{t("account.signOutAsk")}</DialogTitle>
        <DialogDescription>{t("account.signOutHelp")}</DialogDescription>
        <DialogActions>
          <Button variant="slate" loading={busy} onClick={() => void signOut()}>
            {t("account.signOut")}
          </Button>
          <Button variant="link" className="justify-self-center" onClick={onClose}>
            {t("common:action.cancel")}
          </Button>
        </DialogActions>
      </DialogContent>
    </Dialog>
  );
}
