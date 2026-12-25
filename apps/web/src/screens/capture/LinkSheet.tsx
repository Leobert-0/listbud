import type { AppError, ReceiptLink } from "@listbud/domain";
import { currentSummary } from "@listbud/ledger";
import {
  BillRow,
  Button,
  DateText,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerTitle,
  ErrorNote,
  ListRow,
  Money,
  Skeleton,
} from "@listbud/ui";
import { ArrowLeft, Clock, ListChecks, Receipt, Wallet } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLatestPayments } from "@/lib/billQueries";
import { useBills, useCategoryLookup } from "@/lib/queries";
import { useToday } from "@/lib/useToday";

export type Destination =
  | { type: "newExpense" }
  | { type: "later" }
  /** `name` is of the bill, for the message after saving. */
  | { type: "record"; link: ReceiptLink; name: string };

const choices = [
  { name: "newExpense", icon: Wallet },
  { name: "bill", icon: ListChecks },
  { name: "payment", icon: Receipt },
  { name: "later", icon: Clock },
] as const;

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The photo is saved already, so there is nothing to save for later. */
  isSaved?: boolean;
  onChoose: (destination: Destination) => void;
};
type Step = "choices" | "bill" | "payment";

/** What the photo is for. */
export function LinkSheet({ open, onOpenChange, isSaved = false, onChoose }: Props) {
  const { t } = useTranslation(["receipts", "common"]);
  const [step, setStep] = useState<Step>("choices");
  const [wasOpen, setWasOpen] = useState(open);
  // Every time it opens, it starts with the choices again.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setStep("choices");
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent aria-describedby={undefined}>
        <div className="mb-3 flex items-center gap-1">
          {step === "choices" ? null : (
            <Button
              variant="icon"
              className="-ml-3"
              aria-label={t("common:action.back")}
              onClick={() => setStep("choices")}
            >
              <ArrowLeft aria-hidden />
            </Button>
          )}
          <DrawerTitle className="mb-0">{t(`link.title.${step}`)}</DrawerTitle>
        </div>
        <DrawerBody>
          {step === "choices" ? (
            <ul className="divide-y divide-hairline">
              {choices
                .filter(({ name }) => !(isSaved && name === "later"))
                .map(({ name, icon: Icon }) => (
                  <li key={name}>
                    <button
                      type="button"
                      onClick={() => (name === "bill" || name === "payment" ? setStep(name) : onChoose({ type: name }))}
                      className="flex min-h-16 w-full items-center gap-3 text-left text-body text-ink focus-visible:-outline-offset-2"
                    >
                      <Icon aria-hidden className="size-6 text-ink-muted" />
                      {t(`link.${name}`)}
                    </button>
                  </li>
                ))}
            </ul>
          ) : step === "bill" ? (
            <Bills onChoose={onChoose} />
          ) : (
            <Payments onChoose={onChoose} />
          )}
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}

/** One row for each bill, with the due date that matters now. An earlier one is found on the bill itself. */
function Bills({ onChoose }: Pick<Props, "onChoose">) {
  const { t } = useTranslation("receipts");
  const today = useToday();
  const bills = useBills(today);
  const categoryOf = useCategoryLookup();
  const summaries = bills.data?.summaries ?? [];
  const billIds = [...new Set(summaries.map(({ bill }) => bill.id))];
  const current = billIds.flatMap((id) => currentSummary(summaries.filter(({ bill }) => bill.id === id)) ?? []);
  return (
    <Rows query={bills} empty={current.length === 0 ? t("link.noBills") : null}>
      {current.map(({ bill, period, paidCentavos, paidOn, status }) => (
        <BillRow
          key={bill.id}
          name={bill.name}
          category={categoryOf(bill.categoryId)}
          dueOn={period.dueOn}
          today={today}
          amount={period.amountCentavos}
          paid={paidCentavos}
          paidOn={paidOn}
          status={status}
          onPress={() => onChoose({ type: "record", link: { entity: "billPeriod", id: period.id }, name: bill.name })}
        />
      ))}
    </Rows>
  );
}

function Payments({ onChoose }: Pick<Props, "onChoose">) {
  const { t } = useTranslation(["receipts", "common"]);
  const today = useToday();
  const payments = useLatestPayments();
  return (
    <Rows query={payments} empty={payments.data?.length === 0 ? t("link.noPayments") : null}>
      {payments.data?.map(({ payment, bill }) => (
        <ListRow
          key={payment.id}
          title={bill.name}
          subtitle={
            <>
              <DateText date={payment.paidOn} today={today} />
              {`, ${t(`common:method.${payment.method}`)}`}
            </>
          }
          trailing={<Money size="row" amount={payment.amountCentavos} />}
          onPress={() => onChoose({ type: "record", link: { entity: "payment", id: payment.id }, name: bill.name })}
        />
      ))}
    </Rows>
  );
}

type RowsProps = {
  query: { isPending: boolean; error: AppError | null; refetch: () => unknown };
  empty: string | null;
  children: ReactNode;
};

function Rows({ query, empty, children }: RowsProps) {
  const { t } = useTranslation(["common", "errors"]);
  if (query.error) return <ErrorNote message={t(query.error.messageKey)} onRetry={() => void query.refetch()} />;
  if (query.isPending) {
    return (
      <div aria-busy>
        <Skeleton shape="row" />
        <Skeleton shape="row" />
      </div>
    );
  }
  if (empty) return <p className="py-2 text-body">{empty}</p>;
  return <ul className="-mx-4 divide-y divide-hairline">{children}</ul>;
}
