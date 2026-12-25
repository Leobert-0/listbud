import {
  Checkbox,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Textarea,
} from "@listbud/ui";
import { Search, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Section } from "./Section";

const payments = ["Cash", "GCash", "Maya", "Bank transfer", "Card", "Other"];

export function FieldSection() {
  const { t } = useTranslation(["common", "errors"]);
  return (
    <>
      <Section title="Input">
        <div>
          <Label htmlFor="g-name">Bill name</Label>
          <Input id="g-name" placeholder="Meralco" />
        </div>
        <div>
          <Label htmlFor="g-note" optional={t("optional")}>
            Account number
          </Label>
          <Input id="g-note" defaultValue="Sample 0000" />
        </div>
        <div>
          <Label htmlFor="g-error">Amount</Label>
          <Input id="g-error" aria-invalid aria-describedby="g-error-text" defaultValue="0" inputMode="decimal" />
          <p id="g-error-text" className="mt-1 flex items-center gap-1 text-caption text-danger">
            <TriangleAlert aria-hidden className="size-4 shrink-0" />
            {t("errors:amount.aboveZero")}
          </p>
        </div>
        <div>
          <Label htmlFor="g-search">Search expenses</Label>
          <Input id="g-search" type="search" icon={<Search />} />
        </div>
        <div>
          <Label htmlFor="g-disabled">Household</Label>
          <Input id="g-disabled" disabled defaultValue="Santos family" />
        </div>
      </Section>
      <Section title="Textarea">
        <div>
          <Label htmlFor="g-text" optional={t("optional")}>
            Note
          </Label>
          <Textarea id="g-text" defaultValue="Split with the neighbours" />
        </div>
        <div>
          <Label htmlFor="g-text-error">Note with an error</Label>
          <Textarea id="g-text-error" aria-invalid />
        </div>
        <div>
          <Label htmlFor="g-text-off">Note, disabled</Label>
          <Textarea id="g-text-off" disabled />
        </div>
      </Section>
      <Section title="Checkbox">
        <Toggles kind="checkbox" />
      </Section>
      <Section title="Switch">
        <Toggles kind="switch" />
      </Section>
      <Section title="Select">
        <PaymentSelect id="g-select" label="Payment method" />
        <PaymentSelect id="g-select-chosen" label="With a choice" initial="GCash" />
        <PaymentSelect id="g-select-error" label="With an error" invalid />
        <PaymentSelect id="g-select-off" label="Disabled" disabled />
      </Section>
    </>
  );
}

function Toggles({ kind }: { kind: "checkbox" | "switch" }) {
  const Control = kind === "checkbox" ? Checkbox : Switch;
  const states = [
    { label: "Off", props: {} },
    { label: "On", props: { defaultChecked: true } },
    ...(kind === "checkbox" ? [{ label: "With an error", props: { "aria-invalid": true } }] : []),
    { label: "Off, disabled", props: { disabled: true } },
    { label: "On, disabled", props: { disabled: true, defaultChecked: true } },
  ];
  return (
    <div className="divide-y divide-hairline rounded-lg bg-surface">
      {states.map(({ label, props }) => (
        <div key={label} className="flex min-h-16 items-center gap-4 px-4">
          <Control id={`g-${kind}-${label}`} {...props} />
          <label htmlFor={`g-${kind}-${label}`} className="text-body text-ink">
            {label}
          </label>
        </div>
      ))}
    </div>
  );
}

type PaymentSelectProps = { id: string; label: string; initial?: string; invalid?: boolean; disabled?: boolean };

function PaymentSelect({ id, label, initial = "", invalid = false, disabled = false }: PaymentSelectProps) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Select disabled={disabled} defaultValue={initial}>
        <SelectTrigger id={id} aria-invalid={invalid}>
          <SelectValue placeholder="Choose one" />
        </SelectTrigger>
        <SelectContent>
          {payments.map((payment) => (
            <SelectItem key={payment} value={payment}>
              {payment}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
