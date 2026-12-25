import { ChevronDown } from "lucide-react";
import { type ReactNode, useId } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "../../lib/cn";

type Props = {
  /** The form keeps this in preferences, so the section is as the person left it. */
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
};

/** The optional fields of a form. They stay in the page while closed, so nothing typed is lost. */
export function MoreDetails({ open, onOpenChange, children }: Props) {
  const { t } = useTranslation("common");
  const id = useId();
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => onOpenChange(!open)}
        className="inline-flex min-h-12 items-center gap-2 text-button text-ink-muted"
      >
        {t("form.moreDetails")}
        <ChevronDown aria-hidden className={cn("size-5 transition-transform duration-fast", open && "rotate-180")} />
      </button>
      <div id={id} hidden={!open} className={open ? "grid gap-6 pt-3" : undefined}>
        {children}
      </div>
    </div>
  );
}
