import type { BillStatus } from "@listbud/domain";
import { builtInCategories } from "@listbud/ledger";
import {
  Button,
  Card,
  CategoryTile,
  ChipGroup,
  type Column,
  DataTable,
  DateText,
  DetailRow,
  EmptyState,
  ErrorNote,
  InitialsAvatar,
  LabelBadge,
  ListCard,
  ListRow,
  Money,
  OptionSheet,
  SearchField,
  SectionHeading,
  SegmentedControl,
  StatusBadge,
} from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Section } from "./Section";

const TODAY = "2026-12-25";
const statuses: readonly BillStatus[] = ["overdue", "due-soon", "upcoming", "paid"];

type SampleBill = { id: string; name: string; dueOn: string; amount: number; status: BillStatus };
const bills: readonly SampleBill[] = [
  { id: "water", name: "Tubig ng Bayan", dueOn: "2026-12-20", amount: 612_40, status: "overdue" },
  { id: "power", name: "Meralco", dueOn: "2026-12-28", amount: 2_450_75, status: "due-soon" },
  {
    id: "rent",
    name: "Upa sa bahay ni Aling Nena sa Barangay San Isidro",
    dueOn: "2027-01-05",
    amount: 8_500_00,
    status: "upcoming",
  },
];
const columns: readonly Column<SampleBill>[] = [
  { id: "name", header: "Name", sortBy: (bill) => bill.name, cell: (bill) => bill.name, total: "Total" },
  {
    id: "due",
    header: "Due",
    sortBy: (bill) => bill.dueOn,
    cell: (bill) => <DateText date={bill.dueOn} today={TODAY} style="short" />,
  },
  {
    id: "amount",
    header: "Amount",
    align: "end",
    sortBy: (bill) => bill.amount,
    cell: (bill) => <Money amount={bill.amount} />,
    total: <Money amount={11_563_15} />,
  },
  { id: "status", header: "Status", cell: (bill) => <StatusBadge status={bill.status} /> },
];

export function ContentSection() {
  const { t } = useTranslation(["common", "categories", "errors"]);
  const [selected, setSelected] = useState<string | null>(null);
  return (
    <>
      <Section title="Money and dates">
        <Card className="grid justify-items-start gap-2 text-body">
          <Money size="stat" amount={2_450_75} />
          <Money size="row" amount={18_420_00} />
          <span>
            <Money amount={500_00} /> in a sentence, <Money amount={18_420_00} short /> on a chart
          </span>
          {["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-28", "2027-01-05"].map((date) => (
            <DateText key={date} date={date} today={TODAY} />
          ))}
          <DateText date="2026-12-28" today={TODAY} style="long" />
          <span>{t("day.overdue", { count: 5 })}</span>
        </Card>
      </Section>
      <Section title="Badges">
        <div className="flex flex-wrap items-center gap-2">
          {statuses.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
          <LabelBadge>{t("sampleData")}</LabelBadge>
          <InitialsAvatar name="Liza Santos" />
          <InitialsAvatar name="Marco" />
        </div>
      </Section>
      <Section title="List">
        <SectionHeading
          title="Bills this month"
          action={
            <Button variant="link" size="sm">
              See all
            </Button>
          }
        />
        <ListCard label="Bills this month">
          {bills.map((bill, index) => (
            <ListRow
              key={bill.id}
              leading={<CategoryTile category={{ icon: "zap" }} />}
              title={bill.name}
              subtitle={<DateText date={bill.dueOn} today={TODAY} />}
              trailing={
                <>
                  <Money size="row" amount={bill.amount} />
                  <StatusBadge status={bill.status} />
                </>
              }
              onPress={() => undefined}
              disabled={index === 2}
            />
          ))}
          <ListRow title="A row that does not open" />
        </ListCard>
        <Card>
          <dl className="divide-y divide-hairline">
            <DetailRow label="Due">
              <DateText date="2026-12-28" today={TODAY} style="long" />
            </DetailRow>
            <DetailRow label="Payment method">GCash</DetailRow>
          </dl>
        </Card>
      </Section>
      <Section title="Category tile">
        <ul className="grid gap-3">
          {builtInCategories.map((category, index) => (
            <li key={category.id} className="flex items-center gap-3 text-body text-ink">
              <CategoryTile category={category} size={index === 0 ? 48 : 40} />
              {t(`categories:${category.id}.name`)}
            </li>
          ))}
        </ul>
      </Section>
      <ChoiceSection />
      <Section title="Empty and error">
        <EmptyState
          message="Bills you add will show here, soonest first."
          action={<Button variant="slate">Add a bill</Button>}
        />
        <ErrorNote message={t("errors:files.failed")} onRetry={() => undefined} />
      </Section>
      <Section title="Data table">
        <DataTable
          label="Bills"
          columns={columns}
          rows={bills}
          rowId={(bill) => bill.id}
          selectedId={selected}
          onSelect={(bill) => setSelected(bill.id)}
          initialSort={{ columnId: "due", direction: "ascending" }}
        />
      </Section>
    </>
  );
}

function ChoiceSection() {
  const [filter, setFilter] = useState<string>("all");
  const [people, setPeople] = useState<string[]>(["Liza"]);
  const [language, setLanguage] = useState("en");
  const [search, setSearch] = useState("Meralco");
  const [day, setDay] = useState<string | null>(null);
  return (
    <Section title="Choices">
      <ChipGroup
        label="A filter in one row"
        layout="scroll"
        options={["all", "overdue", "due soon", "upcoming", "paid"].map((value) => ({ value, label: value }))}
        value={filter}
        onChange={setFilter}
      />
      <ChipGroup
        multiple
        label="More than one"
        options={["Liza", "Marco", "Nena"].map((value) => ({ value, label: value }))}
        value={people}
        onChange={setPeople}
      />
      <SegmentedControl
        label="Language"
        options={[
          { value: "en", label: "English" },
          { value: "fil", label: "Filipino" },
        ]}
        value={language}
        onChange={setLanguage}
      />
      <SearchField label="Search expenses" value={search} onChange={setSearch} />
      <OptionSheet
        label="Remind at"
        placeholder="Choose a time"
        options={["8:00 AM", "12:00 PM", "6:00 PM"].map((value) => ({ value, label: value }))}
        value={day}
        onChange={setDay}
      />
    </Section>
  );
}
