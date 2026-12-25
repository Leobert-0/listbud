import type { Month } from "@listbud/domain";
import { ArrowLeft, ArrowRight, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../primitives/button";
import { Drawer, DrawerTrigger } from "../../primitives/drawer";
import { OptionList } from "../option-sheet/OptionList";

type Props = {
  month: Month;
  /** Those that can be opened, latest first. `month` is one of them. */
  months: readonly Month[];
  /** "December", or "December 2025" in another year. */
  titleOf: (month: Month) => string;
  onChange: (month: Month) => void;
};

/** One month back or forward, or any month from a list. */
export function MonthPicker({ month, months, titleOf, onChange }: Props) {
  const { t } = useTranslation("common");
  const [open, setOpen] = useState(false);
  const index = months.indexOf(month);
  const earlier = months[index + 1];
  const later = months[index - 1];
  return (
    <div className="-mx-3 flex items-center justify-between gap-2">
      <Button
        variant="icon"
        aria-label={t("month.earlier")}
        disabled={!earlier}
        onClick={() => earlier && onChange(earlier)}
      >
        <ArrowLeft aria-hidden />
      </Button>
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerTrigger className="flex min-h-12 min-w-0 items-center gap-1 rounded-full px-4 text-body font-medium text-ink">
          <span className="sr-only">{t("month.choose")}: </span>
          <span aria-live="polite">{titleOf(month)}</span>
          <ChevronDown aria-hidden className="size-5 shrink-0 text-mute" />
        </DrawerTrigger>
        <OptionList
          title={t("month.choose")}
          options={months.map((value) => ({ value, label: titleOf(value) }))}
          value={month}
          onChoose={(chosen) => {
            onChange(chosen);
            setOpen(false);
          }}
        />
      </Drawer>
      <Button variant="icon" aria-label={t("month.later")} disabled={!later} onClick={() => later && onChange(later)}>
        <ArrowRight aria-hidden />
      </Button>
    </div>
  );
}
