import { Button, toast } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ActionBand } from "@/layout/ActionBand";
import { StackShell } from "@/layout/StackShell";
import { useKeyboardOpen } from "@/lib/useKeyboardOpen";
import { useAsk, useMayAskOnline } from "@/providers/AskProvider";
import { AskConversation } from "./AskConversation";
import { AskInput } from "./AskInput";

/** M-21 */
export function AskScreen() {
  const { t } = useTranslation(["ask", "common"]);
  const { turns, isAnswering, send } = useAsk();
  const mayAskOnline = useMayAskOnline();
  const keyboardOpen = useKeyboardOpen();
  const clear = () => {
    send({ type: "CLEAR" });
    toast(t("cleared"), {
      action: { label: t("common:action.undo"), onClick: () => send({ type: "RESTORE", turns }) },
    });
  };
  return (
    <StackShell
      title={t("short")}
      action={
        turns.length > 0 && !isAnswering ? (
          <Button variant="link" size="sm" className="px-2" onClick={clear}>
            {t("clear")}
          </Button>
        ) : null
      }
      footer={
        <ActionBand
          secondary={
            keyboardOpen ? null : (
              <Link
                to="/privacy"
                className="-mb-3 flex min-h-12 items-center justify-self-start text-caption text-mute underline underline-offset-4"
              >
                {t(mayAskOnline ? "privacyOnline" : "privacy")}
              </Link>
            )
          }
        >
          <AskInput />
        </ActionBand>
      }
    >
      <AskConversation />
    </StackShell>
  );
}
