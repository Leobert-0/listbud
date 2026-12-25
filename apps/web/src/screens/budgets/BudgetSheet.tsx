import { type Centavos, centavosSchema, message } from "@listbud/domain";
import { AmountField, Button, Drawer, DrawerBody, DrawerContent, DrawerTitle } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { useAppForm } from "@/lib/useAppForm";

const budgetFormSchema = z.object({
  amountCentavos: centavosSchema.nullable().refine((amount) => (amount ?? 0) > 0, message("errors:amount.aboveZero")),
});

type FormProps = {
  /** Null for a new budget. */
  amount: Centavos | null;
  /** The month as it is on the screen. */
  month: string;
  onSave: (amount: Centavos) => void;
  onRemove: () => void;
};
type Props = FormProps & { title: string; open: boolean; onOpenChange: (open: boolean) => void };

/** The amount of one budget, on top of the list. */
export function BudgetSheet({ title, open, onOpenChange, ...form }: Props) {
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent aria-describedby={undefined}>
        <DrawerTitle>{title}</DrawerTitle>
        <DrawerBody>
          <BudgetForm {...form} />
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

function BudgetForm({ amount, month, onSave, onRemove }: FormProps) {
  const { t } = useTranslation("budgets");
  const { set, errorOf, watch, handleSubmit } = useAppForm({
    schema: budgetFormSchema,
    defaultValues: { amountCentavos: amount },
  });
  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ amountCentavos }) => (amountCentavos === null ? undefined : onSave(amountCentavos)))}
      className="grid gap-6"
    >
      <div data-field="amountCentavos">
        <AmountField
          label={t("form.amount")}
          helper={t("form.from", { month })}
          value={watch("amountCentavos")}
          onChange={(next) => set("amountCentavos", next)}
          error={errorOf("amountCentavos")}
          autoFocus
        />
      </div>
      <div className="grid gap-3">
        <Button variant="slate" type="submit" className="w-full">
          {t("form.save")}
        </Button>
        {amount === null ? null : (
          <>
            <Button variant="danger" className="w-full" onClick={onRemove}>
              {t("form.remove")}
            </Button>
            <p className="text-caption text-mute">{t("form.removeHelp")}</p>
          </>
        )}
      </div>
    </form>
  );
}
