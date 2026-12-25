import { useBlocker } from "@tanstack/react-router";
import { type ComponentProps, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { LeaveDialog } from "./LeaveDialog";

type Props = {
  when: boolean;
  onLeave?: () => void;
  /** For something else than a form. */
  words?: ComponentProps<typeof LeaveDialog>["words"];
};

/** Goes inside a form. Turn `when` off before leaving after a save. */
export function UnsavedChangesGuard({ when, onLeave, words }: Props) {
  const { t } = useTranslation("common");
  const shouldBlock = useCallback(() => when, [when]);
  const { status, proceed, reset } = useBlocker({
    shouldBlockFn: shouldBlock,
    enableBeforeUnload: shouldBlock,
    withResolver: true,
  });
  const ofForm = {
    title: t("leave.title"),
    message: t("leave.message"),
    keep: t("leave.keep"),
    leave: t("leave.leave"),
  };
  return (
    <LeaveDialog
      open={status === "blocked"}
      words={words ?? ofForm}
      onKeep={() => reset?.()}
      onLeave={() => {
        onLeave?.();
        proceed?.();
      }}
    />
  );
}
