import {
  addDays,
  type Centavos,
  type Frequency,
  type LocalDate,
  MAX_RECEIPTS_PER_RECORD,
  type PaymentMethod,
} from "@listbud/domain";
import { builtInCategories, dueDatesUntil } from "@listbud/ledger";
import {
  AmountField,
  CategoryPicker,
  DateField,
  Field,
  Input,
  MethodPicker,
  MoreDetails,
  PhotoField,
  PhotoThumb,
  ReminderPicker,
  RepeatPicker,
} from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Section } from "./Section";

const TODAY = "2026-12-25";
const samplePhoto = (id: number) => ({
  id: String(id),
  url: `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="120"><text x="8" y="24" font-size="14">SAMPLE</text></svg>')}`,
});

export function FormSection() {
  const { t } = useTranslation(["common", "categories", "errors"]);
  const [amount, setAmount] = useState<Centavos | null>(2_450_75);
  const [empty, setEmpty] = useState<Centavos | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [chosen, setChosen] = useState("tuition");
  const [spentOn, setSpentOn] = useState<LocalDate>(TODAY);
  const [badDate, setBadDate] = useState<LocalDate>("2026-12-28");
  const [firstDueOn, setFirstDueOn] = useState<LocalDate>("2026-12-31");
  const [method, setMethod] = useState<PaymentMethod>("cash");
  const [frequency, setFrequency] = useState<Frequency>("monthly");
  const [reminders, setReminders] = useState([3, 1, 0]);
  const [photos, setPhotos] = useState([samplePhoto(1), samplePhoto(2)]);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const categories = builtInCategories.map(({ id, icon, searchWords }) => ({
    id,
    icon,
    name: t(`categories:${id}.name`),
    searchWords: [...searchWords.en, ...searchWords.fil],
  }));

  // Enough years for three yearly dates.
  const nextDates = dueDatesUntil({ frequency, firstDueOn, lastDueOn: null }, addDays(firstDueOn, 1200)).slice(1);

  return (
    <Section title="Forms">
      <AmountField label="Amount" value={amount} onChange={setAmount} />
      <AmountField
        label="Amount with an error"
        value={empty}
        onChange={setEmpty}
        error={empty ? undefined : t("errors:amount.aboveZero")}
      />
      <CategoryPicker
        label="Category"
        categories={categories}
        value={category}
        onChange={setCategory}
        error={category ? undefined : t("errors:category.required")}
      />
      <CategoryPicker label="Category, chosen" categories={categories} value={chosen} onChange={setChosen} />
      <DateField label="Date" value={spentOn} today={TODAY} max={TODAY} onChange={setSpentOn} />
      <DateField
        label="Date with an error"
        value={badDate}
        today={TODAY}
        max={TODAY}
        onChange={setBadDate}
        error={badDate > TODAY ? t("errors:date.invalid") : undefined}
      />
      <DateField label="First due date" quickDays={false} value={firstDueOn} today={TODAY} onChange={setFirstDueOn} />
      <RepeatPicker label="Repeat" value={frequency} onChange={setFrequency} nextDates={nextDates} />
      <ReminderPicker label="Remind me" value={reminders} onChange={setReminders} />
      <MethodPicker label="Payment method" value={method} onChange={setMethod} />
      <PhotoField
        label="Photos"
        count={photos.length}
        max={MAX_RECEIPTS_PER_RECORD}
        onAdd={() => setPhotos((all) => [...all, samplePhoto(Date.now())])}
      >
        {photos.map(({ id, url }, index) => (
          <PhotoThumb
            key={id}
            number={index + 1}
            url={url}
            onOpen={() => undefined}
            onRemove={() => setPhotos((all) => all.filter((photo) => photo.id !== id))}
          />
        ))}
      </PhotoField>
      <PhotoField label="A PDF, a missing photo and one that loads, only to look at" count={3} max={5}>
        <PhotoThumb number={1} url={undefined} isPdf onOpen={() => undefined} />
        <PhotoThumb number={2} url={null} onOpen={() => undefined} />
        <PhotoThumb number={3} url={undefined} onOpen={() => undefined} />
      </PhotoField>
      <PhotoField label="Photos, none yet" count={0} max={MAX_RECEIPTS_PER_RECORD} onAdd={() => undefined} />
      <MoreDetails open={detailsOpen} onOpenChange={setDetailsOpen}>
        <Field label="Note" optional helper="Only your household sees this.">
          {(control) => <Input {...control} />}
        </Field>
      </MoreDetails>
    </Section>
  );
}
