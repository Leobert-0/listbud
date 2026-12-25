import { Search, X } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../primitives/button";

type Props = { label: string; value: string; onChange: (value: string) => void };

export function SearchField({ label, value, onChange }: Props) {
  const { t } = useTranslation("common");
  const input = useRef<HTMLInputElement>(null);
  const clear = () => {
    onChange("");
    input.current?.focus();
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: <search> has no role in older Android WebViews.
    <div role="search" className="relative">
      <Search aria-hidden className="pointer-events-none absolute top-3.5 left-4 size-5 text-mute" />
      <input
        ref={input}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-12 w-full rounded-full border border-slate-edge bg-surface text-ellipsis pr-12 pl-11 text-body text-ink placeholder:text-mute"
      />
      {value ? (
        <Button variant="icon" aria-label={t("search.clear")} onClick={clear} className="absolute top-0 right-0">
          <X aria-hidden />
        </Button>
      ) : null}
    </div>
  );
}
