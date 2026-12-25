import { addDays } from "@listbud/domain";
import type { Language } from "@listbud/i18n";
import { BillRow, Button, LabelBadge, ListCard, Logo, SegmentedControl } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { PlainShell } from "@/layout/PlainShell";
import { useToday } from "@/lib/useToday";
import { usePreferences } from "@/stores/preferences";

type SampleBill = Pick<ComponentProps<typeof BillRow>, "name" | "category" | "status"> & {
  amount: number;
  dueIn: number;
};

/** M-01 */
export function WelcomeScreen() {
  const { t } = useTranslation(["welcome", "common", "settings"]);
  const today = useToday();
  const language = usePreferences((state) => state.language);
  const setLanguage = usePreferences((state) => state.setLanguage);
  const bills: readonly SampleBill[] = [
    { name: "Converge", category: { icon: "wifi" }, dueIn: -5, amount: 1_699_00, status: "overdue" },
    { name: "Meralco", category: { icon: "zap" }, dueIn: 3, amount: 2_450_75, status: "due-soon" },
    { name: t("sampleBills.rent"), category: { icon: "house" }, dueIn: -1, amount: 8_500_00, status: "paid" },
  ];

  return (
    <PlainShell
      actions={
        <>
          <Button variant="primary" className="w-full" asChild>
            <Link to="/welcome/household">{t("start")}</Link>
          </Button>
          <Button variant="link" asChild>
            <Link to="/sign-in">{t("signIn")}</Link>
          </Button>
        </>
      }
    >
      <Logo label="ListBud" />
      <div className="grid gap-3">
        <h1 className="text-heading-lg">{t("headline")}</h1>
        <p className="text-body-lg">{t("about")}</p>
      </div>
      <div className="grid justify-items-start gap-2">
        <LabelBadge>{t("common:sampleData")}</LabelBadge>
        <div className="w-full">
          <ListCard label={t("common:sampleData")}>
            {bills.map(({ dueIn, ...bill }) => (
              <BillRow
                key={bill.name}
                {...bill}
                dueOn={addDays(today, dueIn)}
                paidOn={addDays(today, dueIn)}
                today={today}
              />
            ))}
          </ListCard>
        </div>
      </div>
      <SegmentedControl<Language>
        label={t("settings:language.label")}
        options={[
          { value: "en", label: t("settings:language.en") },
          { value: "fil", label: t("settings:language.fil") },
        ]}
        value={language}
        onChange={setLanguage}
      />
    </PlainShell>
  );
}
