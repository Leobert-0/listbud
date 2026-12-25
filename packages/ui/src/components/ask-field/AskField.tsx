import { MessageSquareText } from "lucide-react";
import { useTranslation } from "react-i18next";

type Props = { /** Something this household could ask now. */ example: string; onPress: () => void };

/** Looks like a field, and opens the conversation. */
export function AskField({ example, onPress }: Props) {
  const { t } = useTranslation("ask");
  return (
    <div>
      <p id="ask-field-label" className="mb-1 text-caption font-medium text-ink">
        {t("title")}
      </p>
      <button
        type="button"
        aria-labelledby="ask-field-label ask-field-example"
        onClick={onPress}
        className="flex min-h-12 w-full items-center gap-3 rounded-full border border-slate-edge bg-surface px-4 py-2 text-left text-body text-mute"
      >
        <MessageSquareText aria-hidden className="size-5 shrink-0" />
        <span id="ask-field-example">{example}</span>
      </button>
    </div>
  );
}
