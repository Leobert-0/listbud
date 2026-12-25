import type { Category } from "@listbud/data";
import { type CategoryKind, customCategoryInputSchema, newId } from "@listbud/domain";
import { builtInCategories } from "@listbud/ledger";
import { Button, type CategoryIcon, Field, IconPicker, Input, SegmentedControl } from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { FormError } from "@/layout/FormError";
import { useAddCategory, useChangeCategory } from "@/lib/categoryQueries";
import { useCategoryNames } from "@/lib/queries";
import { useAppForm } from "@/lib/useAppForm";

const NAME_MAX = 40;
const { name: nameSchema, kind: kindSchema } = customCategoryInputSchema.shape;
const addSchema = z.object({ name: nameSchema, kind: kindSchema });
const newCategory: z.input<typeof addSchema> = { name: "", kind: "expense" };

export function AddCategoryForm({ onDone }: { onDone: () => void }) {
  const { t } = useTranslation(["settings", "nav"]);
  // Made once, so that a second try after a failure does not add it twice.
  const [id] = useState(newId);
  const [icon, setIcon] = useState<CategoryIcon>("package");
  const add = useAddCategory();
  const { text, errorOf, watch, set, handleSubmit } = useAppForm({
    schema: addSchema,
    defaultValues: newCategory,
    firstField: "name",
  });
  const save = handleSubmit((values) => add.mutate({ ...values, id, icon, hidden: false }, { onSuccess: onDone }));
  return (
    <form noValidate onSubmit={save} className="grid gap-6">
      <Field label={t("categories.name")} error={errorOf("name")}>
        {(control) => <Input {...control} {...text("name")} maxLength={NAME_MAX} autoComplete="off" />}
      </Field>
      <SegmentedControl<CategoryKind>
        label={t("categories.kind")}
        options={[
          { value: "expense", label: t("nav:expenses") },
          { value: "bill", label: t("nav:bills") },
        ]}
        value={watch("kind")}
        onChange={(kind) => set("kind", kind)}
      />
      <Icons value={icon} onChange={setIcon} />
      <FormError error={add.error} />
      <Button variant="slate" type="submit" loading={add.isPending} className="w-full">
        {t("categories.save")}
      </Button>
    </form>
  );
}

/** A built-in category can get another name. One that the household made can get another picture too. */
export function ChangeCategoryForm({ category, onDone }: { category: Category; onDone: () => void }) {
  const { t } = useTranslation(["settings", "categories"]);
  const builtIn = builtInCategories.find(({ id }) => id === category.id);
  const firstName = builtIn && t(builtIn.nameKey);
  const shown = useCategoryNames()(category);
  const [icon, setIcon] = useState(shown.icon);
  const change = useChangeCategory();
  const { text, errorOf, handleSubmit } = useAppForm({
    schema: z.object({ name: nameSchema }),
    defaultValues: { name: shown.name },
    firstField: "name",
  });
  const saveAs = (name: string) => {
    // The first name is not a change, or it would stay in one language.
    const nameKey = builtIn && name === firstName ? builtIn.nameKey : null;
    change.mutate({ ...category, icon, nameKey, customName: nameKey ? null : name });
    onDone();
  };
  return (
    <form noValidate onSubmit={handleSubmit(({ name }) => saveAs(name))} className="grid gap-6">
      <Field label={t("categories.name")} error={errorOf("name")}>
        {(control) => <Input {...control} {...text("name")} maxLength={NAME_MAX} autoComplete="off" />}
      </Field>
      {builtIn ? null : <Icons value={icon} onChange={setIcon} />}
      <div className="grid justify-items-center gap-2">
        <Button variant="slate" type="submit" className="w-full">
          {t("categories.save")}
        </Button>
        {firstName && category.customName ? (
          <Button variant="link" onClick={() => saveAs(firstName)}>
            {t("categories.original", { name: firstName })}
          </Button>
        ) : null}
      </div>
    </form>
  );
}

function Icons({ value, onChange }: { value: CategoryIcon; onChange: (icon: CategoryIcon) => void }) {
  const { t } = useTranslation(["settings", "categories"]);
  return (
    <IconPicker
      label={t("categories.icon")}
      // Every picture belongs to one built-in category, whose name says what it shows.
      options={builtInCategories.map(({ icon, nameKey }) => ({ icon, name: t(nameKey) }))}
      value={value}
      onChange={onChange}
    />
  );
}
