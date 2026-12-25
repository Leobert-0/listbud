import { logError } from "@listbud/domain";
import type { ErrorKey } from "@listbud/i18n";
import { Button, ErrorNote } from "@listbud/ui";
import { type ErrorComponentProps, useRouter } from "@tanstack/react-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { PlainShell } from "./PlainShell";

const hasMessageKey = (error: unknown): error is { messageKey: ErrorKey } =>
  typeof error === "object" && error !== null && "messageKey" in error;

/** Instead of a screen that failed. What was typed is a draft on the device, so nothing is lost here. */
export function ErrorScreen({ error, reset }: ErrorComponentProps) {
  const { t } = useTranslation(["common", "errors"]);
  const router = useRouter();
  useEffect(() => logError("[web/ErrorScreen]", error), [error]);
  return (
    <PlainShell
      actions={
        <Button variant="slate" className="w-full" asChild>
          {/* A full load, because whatever failed may still be in memory. */}
          <a href="/">{t("failed.home")}</a>
        </Button>
      }
    >
      <h1 className="text-heading-lg">{t("failed.title")}</h1>
      <ErrorNote
        message={t(hasMessageKey(error) ? error.messageKey : "errors:screen.failed")}
        onRetry={() => {
          reset();
          void router.invalidate();
        }}
      />
    </PlainShell>
  );
}
