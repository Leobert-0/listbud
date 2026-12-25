import type { Category } from "@listbud/data";
import type { CategoryKind } from "@listbud/domain";
import {
  Button,
  CategoryTile,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerTitle,
  ErrorNote,
  ListCard,
  SectionHeading,
  Skeleton,
  Switch,
  toast,
} from "@listbud/ui";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActionBand } from "@/layout/ActionBand";
import { StackShell } from "@/layout/StackShell";
import { useChangeCategory } from "@/lib/categoryQueries";
import { useCategories, useCategoryNames } from "@/lib/queries";
import { AddCategoryForm, ChangeCategoryForm } from "./CategoryForms";

const kinds = ["bill", "expense"] as const satisfies readonly CategoryKind[];

/** M-19 */
export function CategoriesScreen() {
  const { t } = useTranslation(["settings", "nav", "errors"]);
  const categories = useCategories();
  const [open, setOpen] = useState(false);
  /** Null while adding. It stays during the closing animation. */
  const [edited, setEdited] = useState<Category | null>(null);
  const openSheet = (category: Category | null) => {
    setEdited(category);
    setOpen(true);
  };
  const close = () => setOpen(false);

  return (
    <StackShell
      title={t("categories.title")}
      footer={
        <ActionBand>
          <Button variant="primary" className="w-full" onClick={() => openSheet(null)}>
            {t("categories.add")}
          </Button>
        </ActionBand>
      }
    >
      <p className="text-body">{t("categories.help")}</p>
      {categories.isError ? (
        <ErrorNote message={t(categories.error.messageKey)} onRetry={() => void categories.refetch()} />
      ) : null}
      {categories.isPending ? <Waiting /> : null}
      {categories.data
        ? kinds.map((kind) => (
            <CategorySection
              key={kind}
              title={t(kind === "bill" ? "nav:bills" : "nav:expenses")}
              categories={categories.data.filter((category) => category.kind === kind)}
              onEdit={openSheet}
            />
          ))
        : null}
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent aria-describedby={undefined}>
          <DrawerTitle>{t(edited ? "categories.change" : "categories.add")}</DrawerTitle>
          <DrawerBody>
            {edited ? (
              <ChangeCategoryForm key={edited.id} category={edited} onDone={close} />
            ) : (
              <AddCategoryForm
                onDone={() => {
                  close();
                  toast(t("categories.added"));
                }}
              />
            )}
          </DrawerBody>
        </DrawerContent>
      </Drawer>
    </StackShell>
  );
}

type SectionProps = { title: string; categories: readonly Category[]; onEdit: (category: Category) => void };

function CategorySection({ title, categories, onEdit }: SectionProps) {
  const isOnlyOne = categories.filter(({ hidden }) => !hidden).length === 1;
  return (
    <section className="grid gap-3">
      <SectionHeading title={title} />
      <ListCard label={title}>
        {categories.map((category) => (
          <CategoryRow
            key={category.id}
            category={category}
            // A form without any category could not be saved.
            mustStay={isOnlyOne && !category.hidden}
            onEdit={() => onEdit(category)}
          />
        ))}
      </ListCard>
    </section>
  );
}

type RowProps = { category: Category; mustStay: boolean; onEdit: () => void };

function CategoryRow({ category, mustStay, onEdit }: RowProps) {
  const { t } = useTranslation("settings");
  const noteId = useId();
  const change = useChangeCategory();
  const { name, icon } = useCategoryNames()(category);
  const note = mustStay ? t("categories.keepOne") : category.hidden ? t("categories.hidden") : null;
  return (
    <li className="flex items-center gap-3 pr-4">
      <button
        type="button"
        aria-label={t("categories.edit", { name })}
        onClick={onEdit}
        className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pl-4 text-left focus-visible:-outline-offset-2"
      >
        <CategoryTile category={{ icon }} />
        <span className="min-w-0 flex-1">
          <span className="block wrap-anywhere text-body font-medium text-ink">{name}</span>
          {note ? (
            <span id={noteId} className="block text-caption text-mute">
              {note}
            </span>
          ) : null}
        </span>
      </button>
      <Switch
        aria-label={t("categories.show", { name })}
        aria-describedby={mustStay ? noteId : undefined}
        checked={!category.hidden}
        disabled={mustStay}
        onCheckedChange={(shown) => change.mutate({ ...category, hidden: !shown })}
      />
    </li>
  );
}

function Waiting() {
  return (
    <div aria-busy>
      <ListCard>
        <Skeleton shape="row" />
        <Skeleton shape="row" />
        <Skeleton shape="row" />
      </ListCard>
    </div>
  );
}
