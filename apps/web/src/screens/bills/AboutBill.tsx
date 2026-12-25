import type { Bill, Usage } from "@listbud/domain";
import { Card, DetailRow, SectionHeading } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { useCategoryLookup } from "@/lib/queries";

type Props = { bill: Bill; usage: Usage | null };

export function AboutBill({ bill, usage }: Props) {
  const { t } = useTranslation("bills");
  const categoryOf = useCategoryLookup();
  return (
    <section className="grid gap-3">
      <SectionHeading title={t("detail.about")} />
      <Card>
        <dl className="-my-2 divide-y divide-hairline">
          <DetailRow label={t("detail.category")}>{categoryOf(bill.categoryId).name}</DetailRow>
          <DetailRow label={t("detail.repeat")}>{t(`repeat.${bill.recurrence.frequency}`)}</DetailRow>
          {usage ? <DetailRow label={t("detail.usage")}>{`${usage.quantity} ${usage.unit}`}</DetailRow> : null}
          {bill.accountLabel ? <DetailRow label={t("detail.account")}>{bill.accountLabel}</DetailRow> : null}
          {bill.notes ? <DetailRow label={t("detail.notes")}>{bill.notes}</DetailRow> : null}
        </dl>
      </Card>
    </section>
  );
}
