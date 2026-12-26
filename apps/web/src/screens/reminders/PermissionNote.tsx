import type { NotificationPermission } from "@listbud/device";
import { Button, toast } from "@listbud/ui";
import { BellOff } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useReminderRequest } from "@/lib/useReminderRequest";
import { useDevice } from "@/providers/DeviceProvider";

/** Why no reminder will come, and what to do about it. Nothing when they are on. */
export function PermissionNote({ permission }: { permission: NotificationPermission }) {
  const { t } = useTranslation(["reminders", "errors"]);
  const { notifications } = useDevice();
  const request = useReminderRequest();
  const openSettings = async () => {
    const opened = await notifications.openSettings();
    if (!opened.ok) toast.error(t(opened.error.messageKey));
  };
  if (permission === "granted") return null;
  return (
    <div className="grid justify-items-start gap-4">
      <p className="flex gap-3 text-body-lg text-ink">
        <BellOff aria-hidden className="mt-0.5 size-6 shrink-0" />
        {permission === "none" ? t("errors:notifications.browser") : t("off")}
      </p>
      {permission === "ask" ? (
        <Button variant="slate" onClick={() => void request()}>
          {t("request.allow")}
        </Button>
      ) : null}
      {permission === "denied" ? (
        <Button variant="slate" onClick={() => void openSettings()}>
          {t("openSettings")}
        </Button>
      ) : null}
    </div>
  );
}
