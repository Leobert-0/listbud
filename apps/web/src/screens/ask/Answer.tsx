import type { AskRecords, AskTurn } from "@listbud/agent";
import { useEffect, useRef } from "react";
import { AnswerRecords } from "./AnswerRecords";
import { AskDraftCard } from "./AskDraftCard";

type Props = { turn: AskTurn; records: AskRecords | undefined; isLatestDraft: boolean };

export function Answer({ turn, records, isLatestDraft }: Props) {
  const text = useRef<HTMLParagraphElement>(null);
  const hasForm = turn.draft !== undefined;
  const hadForm = useRef(hasForm);

  // The form is long, and its button was at the end. Without it, the page would show what comes after the answer.
  useEffect(() => {
    if (hadForm.current && !hasForm) {
      text.current?.focus({ preventScroll: true });
      text.current?.scrollIntoView?.({ block: "center" }); // jsdom cannot scroll
    }
    hadForm.current = hasForm;
  }, [hasForm]);

  return (
    <div className="grid gap-3">
      <p ref={text} tabIndex={-1} className="wrap-anywhere max-w-[85%] text-body text-ink outline-none">
        {turn.text}
      </p>
      {records && turn.records.length > 0 ? <AnswerRecords refs={turn.records} records={records} /> : null}
      {hasForm ? <AskDraftCard turn={turn} isLatest={isLatestDraft} /> : null}
    </div>
  );
}
