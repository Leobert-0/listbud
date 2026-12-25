import type { LocalDate } from "@listbud/domain";
import {
  Button,
  CategoryTile,
  ChipButton,
  ChipGroup,
  DateField,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@listbud/ui";
import { Check } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCategoryLookup, useFormCategories } from "@/lib/queries";
import { useShortDate } from "@/lib/useShortDate";
import type { ExpensesSearch, Preset } from "./expenseFilter";

type Props = { search: ExpensesSearch; today: LocalDate; onChange: (search: ExpensesSearch) => void };

export function ExpenseFilters({ search, today, onChange }: Props) {
  const { t } = useTranslation("expenses");
  const hasOwnDates = !search.period && Boolean(search.from || search.to);
  const choosePeriod = (period: Preset | "all") =>
    onChange({ ...search, from: undefined, to: undefined, period: period === "all" ? undefined : period });
  return (
    <ChipGroup
      label={t("filter.dates")}
      hideLabel
      layout="scroll"
      options={[
        { value: "all", label: t("filter.allDates") },
        { value: "this-month", label: t("filter.thisMonth") },
        { value: "last-month", label: t("filter.lastMonth") },
      ]}
      value={hasOwnDates ? null : (search.period ?? "all")}
      onChange={choosePeriod}
    >
      <DatesChip search={search} today={today} onChange={onChange} />
      <CategoryChip search={search} onChange={onChange} />
    </ChipGroup>
  );
}

function DatesChip({ search, today, onChange }: Props) {
  const { t } = useTranslation("expenses");
  const dateOf = useShortDate(today);
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState<LocalDate | null>(null);
  const [to, setTo] = useState<LocalDate | null>(null);
  const chosen = search.period ? {} : { from: search.from, to: search.to };

  const label = () => {
    if (chosen.from && chosen.to) return t("filter.range", { from: dateOf(chosen.from), to: dateOf(chosen.to) });
    if (chosen.from) return t("filter.since", { date: dateOf(chosen.from) });
    if (chosen.to) return t("filter.until", { date: dateOf(chosen.to) });
    return t("filter.chooseDates");
  };
  const openSheet = (next: boolean) => {
    if (next) {
      setFrom(chosen.from ?? null);
      setTo(chosen.to ?? null);
    }
    setOpen(next);
  };
  const apply = () => {
    // The other way round means the same days.
    const [first, last] = from && to && from > to ? [to, from] : [from, to];
    onChange({ ...search, period: undefined, from: first ?? undefined, to: last ?? undefined });
    setOpen(false);
  };

  return (
    <Drawer open={open} onOpenChange={openSheet}>
      <DrawerTrigger asChild>
        <ChipButton chosen={Boolean(chosen.from || chosen.to)}>{label()}</ChipButton>
      </DrawerTrigger>
      <DrawerContent aria-describedby={undefined}>
        <DrawerTitle>{t("filter.chooseDates")}</DrawerTitle>
        <DrawerBody className="flex flex-wrap gap-4 pb-1">
          <DateField
            label={t("filter.from")}
            value={from}
            today={today}
            max={today}
            onChange={setFrom}
            quickDays={false}
          />
          <DateField label={t("filter.to")} value={to} today={today} max={today} onChange={setTo} quickDays={false} />
        </DrawerBody>
        <Button variant="slate" className="mt-6 w-full" onClick={apply}>
          {t("filter.showDates")}
        </Button>
      </DrawerContent>
    </Drawer>
  );
}

function CategoryChip({ search, onChange }: Omit<Props, "today">) {
  const { t } = useTranslation("expenses");
  const [open, setOpen] = useState(false);
  const categories = useFormCategories("expense", search.category) ?? [];
  const categoryOf = useCategoryLookup();
  const choose = (category: string | undefined) => {
    onChange({ ...search, category });
    setOpen(false);
  };
  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>
        <ChipButton chosen={search.category !== undefined}>
          {search.category === undefined ? t("filter.category") : categoryOf(search.category).name}
        </ChipButton>
      </DrawerTrigger>
      <DrawerContent aria-describedby={undefined}>
        <DrawerTitle>{t("filter.category")}</DrawerTitle>
        <DrawerBody>
          <ul className="divide-y divide-hairline">
            {[undefined, ...categories].map((category) => (
              <li key={category?.id ?? ""}>
                <button
                  type="button"
                  aria-current={category?.id === search.category}
                  onClick={() => choose(category?.id)}
                  className="flex min-h-14 w-full items-center gap-3 py-2 text-left text-body text-ink focus-visible:-outline-offset-2"
                >
                  {category ? <CategoryTile category={category} /> : null}
                  <span className="flex-1">{category?.name ?? t("filter.anyCategory")}</span>
                  {category?.id === search.category ? <Check aria-hidden className="size-5 shrink-0" /> : null}
                </button>
              </li>
            ))}
          </ul>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
