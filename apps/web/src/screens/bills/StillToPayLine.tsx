import { formatLocalDate, type LocalDate } from "@listbud/domain";
import type { StillToPay } from "@listbud/ledger";
import { Money } from "@listbud/ui";
import { Trans, useTranslation } from "react-i18next";
import { usePreferences } from "@/stores/preferences";

/** A bill without an amount is named, so the total never looks complete when it is not. */
export function StillToPayLine({ toPay, today }: { toPay: StillToPay; today: LocalDate }) {
  const { t } = useTranslation("bills");
  const language = usePreferences((state) => state.language);
  const { amount, withoutAmount } = toPay;
  const month = formatLocalDate(today, language, "monthLong");
  return (
    <div className="grid gap-1">
      {amount > 0 ? (
        <p className="text-balance text-heading-md text-ink">
          <Trans t={t} i18nKey="toPay.left" values={{ month }} components={{ amount: <Money amount={amount} /> }} />
        </p>
      ) : null}
      {amount === 0 && withoutAmount === 0 ? (
        <p className="text-balance text-heading-md text-ink">{t("toPay.nothing", { month })}</p>
      ) : null}
      {withoutAmount > 0 ? <p>{t("toPay.withoutAmount", { count: withoutAmount })}</p> : null}
    </div>
  );
}
