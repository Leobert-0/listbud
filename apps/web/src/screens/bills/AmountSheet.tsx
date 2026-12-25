import { type BillPeriod, type Centavos, centavosSchema, message, type Usage } from "@listbud/domain";
import { AmountField, Button, Drawer, DrawerBody, DrawerContent, DrawerTitle, Field, Input } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { useAppForm } from "@/lib/useAppForm";

const amountSchema = z.object({
  amountCentavos: centavosSchema.nullable().refine((amount) => (amount ?? 0) > 0, message("errors:amount.aboveZero")),
  /** Not money, so a decimal number is fine. */
  usage: z.string().regex(/^\d{0,6}([.,]\d{0,3})?$/, message("errors:number.invalid")),
});

type Change = { amountCentavos: Centavos; usage: Usage | null };
type FormProps = { period: BillPeriod; usageUnit: Usage["unit"] | undefined; onSave: (change: Change) => void };
type Props = FormProps & { open: boolean; onOpenChange: (open: boolean) => void };

/** For the day the bill arrives, and for a mistake. */
export function AmountSheet({ open, onOpenChange, ...form }: Props) {
  const { t } = useTranslation("bills");
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent aria-describedby={undefined}>
        <DrawerTitle>
          {t(form.period.amountCentavos === null ? "enterAmount.action" : "enterAmount.change")}
        </DrawerTitle>
        <DrawerBody>
          <AmountForm {...form} />
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

function AmountForm({ period, usageUnit, onSave }: FormProps) {
  const { t } = useTranslation("bills");
  const { set, text, errorOf, watch, handleSubmit } = useAppForm({
    schema: amountSchema,
    defaultValues: { amountCentavos: period.amountCentavos, usage: period.usage ? String(period.usage.quantity) : "" },
  });
  const save = handleSubmit(({ amountCentavos, usage }) => {
    if (amountCentavos === null) return;
    const quantity = Number(usage.replace(",", "."));
    onSave({ amountCentavos, usage: usageUnit && quantity > 0 ? { quantity, unit: usageUnit } : period.usage });
  });
  return (
    <form noValidate onSubmit={save} className="grid gap-6">
      <div data-field="amountCentavos">
        <AmountField
          label={t("form.amount")}
          value={watch("amountCentavos")}
          onChange={(amount) => set("amountCentavos", amount)}
          error={errorOf("amountCentavos")}
          autoFocus
        />
      </div>
      {usageUnit ? (
        <Field label={t("enterAmount.usage", { unit: usageUnit })} optional error={errorOf("usage")}>
          {(control) => <Input {...control} {...text("usage")} inputMode="decimal" autoComplete="off" />}
        </Field>
      ) : null}
      <Button variant="slate" type="submit" className="w-full">
        {t("enterAmount.save")}
      </Button>
    </form>
  );
}
