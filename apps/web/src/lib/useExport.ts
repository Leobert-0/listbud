import { type LocalDate, track } from "@listbud/domain";
import { decimalPesos, exportRows, toCsv } from "@listbud/ledger";
import { toast } from "@listbud/ui";
import { useTranslation } from "react-i18next";
import { useRepositories } from "@/providers/DataProvider";
import { useDevice } from "@/providers/DeviceProvider";
import { useCategoryLookup, useMembers } from "./queries";

/** Makes a file and hands it to the Android share sheet, or downloads it in a browser. */
export function useExport() {
  const { t } = useTranslation(["settings", "common", "errors"]);
  const { bills, payments, expenses, backups } = useRepositories();
  const { share } = useDevice();
  const members = useMembers();
  const categoryOf = useCategoryLookup();

  const send = async (kind: "csv" | "backup", name: string, content: string, type: string) => {
    const shared = await share.file(name, new Blob([content], { type }));
    if (shared.ok) track("export_created", { kind });
    else toast.error(t(shared.error.messageKey));
    return shared.ok;
  };

  return {
    /** False when there is nothing to put in the file. */
    async csv(range: { from: LocalDate; to: LocalDate }): Promise<boolean> {
      // Bills that ended are in the list as well, so every payment finds its name.
      const [billList, paymentList, expenseList] = await Promise.all([
        bills.list(),
        payments.list(range),
        expenses.list(range),
      ]);
      const failed = [billList, paymentList, expenseList].find(({ ok }) => !ok);
      if (failed && !failed.ok) toast.error(t(failed.error.messageKey));
      if (!billList.ok || !paymentList.ok || !expenseList.ok) return true;

      const rows = exportRows({
        ...range,
        bills: billList.data,
        payments: paymentList.data,
        expenses: expenseList.data,
      });
      if (rows.length === 0) return false;
      const nameOf = new Map(members.data?.map(({ userId, displayName }) => [userId, displayName]));
      const columns = ["date", "type", "category", "name", "amount", "method", "payer", "reference", "note"] as const;
      const csv = toCsv([
        columns.map((column) => t(`export.column.${column}`)),
        ...rows.map((row) => [
          row.date,
          t(`export.type.${row.source}`),
          categoryOf(row.categoryId).name,
          row.name,
          decimalPesos(row.amount),
          t(`common:method.${row.method}`),
          nameOf.get(row.paidBy ?? "") ?? "",
          row.reference,
          row.note,
        ]),
      ]);
      await send("csv", `listbud-${range.from}-to-${range.to}.csv`, csv, "text/csv");
      return true;
    },

    /** False when there is no file. The person knows why. */
    async backup(today: LocalDate): Promise<boolean> {
      const made = await backups.create(new Date());
      if (made.ok) return send("backup", `listbud-backup-${today}.json`, JSON.stringify(made.data), "application/json");
      toast.error(t(made.error.messageKey));
      return false;
    },
  };
}
