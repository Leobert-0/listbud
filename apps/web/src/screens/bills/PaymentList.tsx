import type { LocalDate, Payment } from "@listbud/domain";
import {
  Button,
  Card,
  DateText,
  DetailRow,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerTitle,
  ListCard,
  ListRow,
  Money,
  SectionHeading,
} from "@listbud/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useBillActions } from "@/lib/billQueries";
import { useMembers } from "@/lib/queries";

type Props = { payments: readonly Payment[]; canEdit: boolean; today: LocalDate };

export function PaymentList({ payments, canEdit, today }: Props) {
  const { t } = useTranslation(["bills", "common"]);
  const members = useMembers();
  const { removePayment } = useBillActions(today);
  const [opened, setOpened] = useState<Payment | null>(null);
  const [open, setOpen] = useState(false);
  const nameOf = (userId: string | null) => members.data?.find((member) => member.userId === userId)?.displayName;

  return (
    <section className="grid gap-3">
      <SectionHeading title={t("detail.payments")} />
      {payments.length === 0 ? (
        <p>{t("empty.noPayments")}</p>
      ) : (
        <ListCard label={t("detail.payments")}>
          {payments.map((payment) => (
            <ListRow
              key={payment.id}
              title={<DateText date={payment.paidOn} today={today} style="short" />}
              subtitle={[t(`common:method.${payment.method}`), nameOf(payment.paidBy)].filter(Boolean).join(", ")}
              trailing={<Money size="row" amount={payment.amountCentavos} />}
              onPress={() => {
                setOpened(payment);
                setOpen(true);
              }}
            />
          ))}
        </ListCard>
      )}
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent aria-describedby={undefined}>
          <DrawerTitle>{t("payment.title")}</DrawerTitle>
          <DrawerBody>
            {opened ? <PaymentDetails payment={opened} paidBy={nameOf(opened.paidBy)} today={today} /> : null}
          </DrawerBody>
          {canEdit && opened ? (
            <Button
              variant="danger"
              className="mt-4 w-full"
              onClick={() => {
                setOpen(false);
                void removePayment(opened);
              }}
            >
              {t("payment.delete")}
            </Button>
          ) : null}
        </DrawerContent>
      </Drawer>
    </section>
  );
}

type DetailsProps = { payment: Payment; paidBy: string | undefined; today: LocalDate };

function PaymentDetails({ payment, paidBy, today }: DetailsProps) {
  const { t } = useTranslation(["bills", "common"]);
  return (
    <Card className="p-0">
      <dl className="divide-y divide-hairline">
        <DetailRow label={t("payment.amount")}>
          <Money amount={payment.amountCentavos} />
        </DetailRow>
        <DetailRow label={t("payment.date")}>
          <DateText date={payment.paidOn} today={today} style="long" />
        </DetailRow>
        <DetailRow label={t("payment.method")}>{t(`common:method.${payment.method}`)}</DetailRow>
        {paidBy ? <DetailRow label={t("payment.by")}>{paidBy}</DetailRow> : null}
        {payment.reference ? <DetailRow label={t("payment.reference")}>{payment.reference}</DetailRow> : null}
        {payment.note ? <DetailRow label={t("payment.note")}>{payment.note}</DetailRow> : null}
      </dl>
    </Card>
  );
}
