import type { AskTurn } from "@listbud/agent";
import { useTranslation } from "react-i18next";
import { useAsk } from "@/providers/AskProvider";
import { BillDraftForm } from "./BillDraftForm";
import { ExpenseDraftForm } from "./ExpenseDraftForm";
import { readDraft } from "./keptDraft";

type Props = {
  turn: AskTurn;
  /** A screen has one mint button, also with two open forms. */
  isLatest: boolean;
};

/** What Ask understood, as the form of M-06 or M-10. Nothing is saved before the person taps Save. */
export function AskDraftCard({ turn, isLatest }: Props) {
  const { t } = useTranslation("ask");
  const { send } = useAsk();
  const draft = readDraft(turn.draft);
  if (!draft) return null;
  const { asked, kept } = draft;
  const edit = (change: Partial<Pick<AskTurn, "text" | "records" | "draft">>) =>
    send({ type: "EDIT_ANSWER", at: turn.at, change });
  const shared = {
    kept,
    isLatest,
    onChange: (changed: unknown) => edit({ draft: changed }),
    onDiscard: () => edit({ draft: undefined, records: [], text: t("draft.discarded") }),
  };
  return (
    <div className="hl-card">
      {asked.kind === "bill" ? (
        <BillDraftForm
          {...shared}
          asked={asked}
          onSaved={(id) =>
            edit({ draft: undefined, records: [{ entity: "billPeriods", id }], text: t("draft.billSaved") })
          }
        />
      ) : (
        <ExpenseDraftForm
          {...shared}
          asked={asked}
          onSaved={(id) =>
            edit({ draft: undefined, records: [{ entity: "expenses", id }], text: t("draft.expenseSaved") })
          }
        />
      )}
    </div>
  );
}
