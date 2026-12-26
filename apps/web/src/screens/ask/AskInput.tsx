import { Button, Input } from "@listbud/ui";
import { type FormEvent, useState } from "react";
import { useTranslation } from "react-i18next";
import { useAsk } from "@/providers/AskProvider";

/** A question, not a letter. */
const QUESTION_MAX = 300;

export function AskInput({ autoFocus = false }: { autoFocus?: boolean }) {
  const { t } = useTranslation("ask");
  const { isAnswering, send } = useAsk();
  const [text, setText] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const question = text.trim();
    if (question === "" || isAnswering) return;
    send({ type: "ASK", question });
    setText("");
  };
  return (
    <form onSubmit={submit} className="flex w-full items-center gap-2">
      <Input
        aria-label={t("field")}
        placeholder={t("placeholder")}
        value={text}
        onChange={(event) => setText(event.target.value)}
        maxLength={QUESTION_MAX}
        enterKeyHint="send"
        autoComplete="off"
        autoFocus={autoFocus} // the sheet was opened to type in it
        className="min-w-0 flex-1"
      />
      <Button type="submit" variant="slate" loading={isAnswering}>
        {t("send")}
      </Button>
    </form>
  );
}
