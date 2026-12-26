import { Check } from "lucide-react";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { Drawer, DrawerBody, DrawerContent, DrawerTitle, DrawerTrigger } from "../../primitives/drawer";
import { type CategoryIcon, CategoryTile } from "../category-tile/CategoryTile";
import { ChipGroup } from "../chip-group/ChipGroup";
import { EmptyState } from "../empty-state/EmptyState";
import { FieldMessage } from "../field/Field";
import { SearchField } from "../search-field/SearchField";

const QUICK_CHOICES = 6;

export type PickerCategory = {
  id: string;
  /** Already translated. */
  name: string;
  icon: CategoryIcon;
  /** Other words that find it, in both languages. */
  searchWords?: readonly string[];
};

type Props = {
  label: string;
  /** The most used first. The first six are chips. */
  categories: readonly PickerCategory[];
  value: string | null;
  onChange: (id: string) => void;
  helper?: string | undefined;
  error?: string | undefined;
};

export function CategoryPicker({ label, categories, value, onChange, helper, error }: Props) {
  const { t } = useTranslation("common");
  const messageId = useId();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const chips = quickChoices(categories, value);
  const found = categories.filter((category) => matches(category, search));

  return (
    <div>
      <ChipGroup
        label={label}
        options={chips.map(({ id, name }) => ({ value: id, label: name }))}
        value={value}
        onChange={onChange}
        describedBy={error || helper ? messageId : undefined}
      >
        <Drawer
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (next) setSearch("");
          }}
        >
          <DrawerTrigger className="inline-flex min-h-12 items-center px-1 text-button-sm text-ink underline underline-offset-4">
            {t("form.allCategories")}
          </DrawerTrigger>
          <DrawerContent height="full" aria-describedby={undefined}>
            <DrawerTitle>{t("form.allCategories")}</DrawerTitle>
            <SearchField label={t("form.searchCategories")} value={search} onChange={setSearch} />
            <DrawerBody className="mt-3">
              {found.length === 0 ? <EmptyState message={t("form.noCategory", { search })} /> : null}
              <ul className="divide-y divide-hairline">
                {found.map((category) => (
                  <li key={category.id}>
                    <button
                      type="button"
                      aria-current={category.id === value}
                      onClick={() => {
                        onChange(category.id);
                        setOpen(false);
                      }}
                      className="flex min-h-16 w-full items-center gap-3 text-left text-body text-ink focus-visible:-outline-offset-2"
                    >
                      <CategoryTile category={category} />
                      <span className="flex-1">{category.name}</span>
                      {category.id === value ? <Check aria-hidden className="size-5 shrink-0" /> : null}
                    </button>
                  </li>
                ))}
              </ul>
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      </ChipGroup>
      <FieldMessage id={messageId} helper={helper} error={error} />
    </div>
  );
}

/** The first six, and always the chosen one, so that a choice from the sheet is visible. */
function quickChoices(categories: readonly PickerCategory[], value: string | null): readonly PickerCategory[] {
  const first = categories.slice(0, QUICK_CHOICES);
  const chosen = categories.find((category) => category.id === value);
  if (!chosen || first.includes(chosen)) return first;
  return [...first.slice(0, -1), chosen];
}

function matches(category: PickerCategory, search: string): boolean {
  const wanted = search.trim().toLocaleLowerCase();
  return [category.name, ...(category.searchWords ?? [])].some((word) => word.toLocaleLowerCase().includes(wanted));
}
