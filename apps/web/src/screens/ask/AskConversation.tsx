import { Button, ChipButton } from "@listbud/ui";
import { LoaderCircle, TriangleAlert } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { useCurrentMember } from "@/lib/queries";
import { useAsk, useAskRecords, useSuggestions } from "@/providers/AskProvider";
import { Answer } from "./Answer";

/** Questions and answers, and what can be asked next. For M-21, the Ask sheet and the Ask panel. */
export function AskConversation() {
  const { t } = useTranslation(["ask", "errors", "common"]);
  const { turns, waiting, isAnswering, error, send } = useAsk();
  const records = useAskRecords();
  const member = useCurrentMember();
  const suggestions = useSuggestions(records);
  const lastQuestion = useRef<HTMLParagraphElement>(null);
  const latestDraft = turns.findLast(({ draft }) => draft !== undefined);
  const lastQuestionAt = turns.findLastIndex(({ role }) => role === "user");

  // The question goes to the top, so its answer can be read from the beginning. jsdom cannot scroll.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs again for each turn, and when the rows are there
  useEffect(() => {
    lastQuestion.current?.scrollIntoView?.({ block: "start" });
  }, [turns.length, records !== undefined]);

  return (
    <div className="grid gap-6">
      {turns.length === 0 ? (
        <div className="grid gap-2 text-body text-ink-muted">
          <p>{t("empty")}</p>
          {member && member.role !== "viewer" ? <p>{t("emptyAdd")}</p> : null}
        </div>
      ) : null}
      <div role="log" aria-label={t("conversation")} className="grid gap-4 empty:hidden">
        {turns.map((turn, index) =>
          turn.role === "user" ? (
            <p
              key={`${turn.role} ${turn.at}`}
              ref={index === lastQuestionAt ? lastQuestion : null}
              className="wrap-anywhere ml-auto max-w-[85%] scroll-mt-20 rounded-lg in-[[role=dialog]]:scroll-mt-0 in-[aside]:scroll-mt-0 bg-slate px-4 py-3 text-body text-surface"
            >
              <span className="sr-only">{t("you")} </span>
              {turn.text}
            </p>
          ) : (
            <Answer
              key={`${turn.role} ${turn.at}`}
              turn={turn}
              records={records}
              isLatestDraft={turn === latestDraft}
            />
          ),
        )}
        {waiting ? (
          <div className="grid justify-items-start gap-1">
            <p className="flex items-center gap-2 text-body text-ink-muted">
              <LoaderCircle aria-hidden className="size-5 animate-spin" />
              {t(waiting)}
            </p>
            {waiting === "slow" ? (
              <Button variant="link" onClick={() => send({ type: "CANCEL" })}>
                {t("common:action.cancel")}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
      {error ? (
        <div role="alert" className="grid justify-items-start gap-3 text-body text-ink">
          <p className="flex gap-2">
            <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />
            {t(error.messageKey)}
          </p>
          <Button variant="slate" size="sm" onClick={() => send({ type: "RETRY" })}>
            {t("common:action.retry")}
          </Button>
        </div>
      ) : null}
      {suggestions.length > 0 && !isAnswering ? (
        <section aria-label={t("suggestions")} className="flex flex-wrap gap-2">
          {suggestions.map((question) => (
            <ChipButton
              key={question}
              chosen={false}
              // A question in Filipino can be longer than the screen.
              className="max-w-full shrink py-2 text-left"
              onClick={() => send({ type: "ASK", question })}
            >
              {question}
            </ChipButton>
          ))}
        </section>
      ) : null}
    </div>
  );
}
