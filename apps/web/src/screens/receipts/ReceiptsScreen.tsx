import { filterReceipts, type ReceiptItem, receiptMonths } from "@listbud/ledger";
import { Button, ChipGroup, EmptyState, ErrorNote, ReceiptGroup, SearchField, ShowMore } from "@listbud/ui";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { type CategoryLookup, useCategoryLookup, useCurrentMember } from "@/lib/queries";
import { useReceiptItems } from "@/lib/receiptQueries";
import { useListParts } from "@/lib/useListParts";
import { useMonthTitle } from "@/lib/useMonthTitle";
import { useToday } from "@/lib/useToday";
import { ReceiptsSkeleton } from "./ReceiptsSkeleton";
import { ReceiptThumbnail } from "./ReceiptThumbnail";
import { type ReceiptsSearch, receiptFilters } from "./receiptFilter";

/** An expense without a shop goes by its category, here and in the search. */
const withName =
  (categoryOf: CategoryLookup) =>
  (item: ReceiptItem): ReceiptItem =>
    item.record && !item.record.name
      ? { ...item, record: { ...item.record, name: categoryOf(item.record.categoryId).name } }
      : item;

/** M-14 */
export function ReceiptsScreen() {
  const { t } = useTranslation(["receipts", "errors"]);
  const search = useSearch({ from: "/_tabs/receipts/" });
  const navigate = useNavigate({ from: "/receipts/" });
  // The address follows the letters a moment later, so the field keeps its own text.
  const [text, setText] = useState(search.q ?? "");
  const receipts = useReceiptItems();
  const categoryOf = useCategoryLookup();
  const monthTitle = useMonthTitle(useToday());
  const member = useCurrentMember();
  const all = (receipts.data ?? []).map(withName(categoryOf));
  const matches = filterReceipts(all, { show: search.show, search: search.q });
  const { shown, showMore } = useListParts(receiptMonths(matches), {
    list: "receipts",
    of: JSON.stringify(search),
    rowsIn: ({ items }) => items.length,
  });

  if (receipts.isError)
    return <ErrorNote message={t(receipts.error.messageKey)} onRetry={() => void receipts.refetch()} />;
  if (receipts.isPending || !member) return <ReceiptsSkeleton />;

  if (all.length === 0) {
    return (
      <EmptyState
        message={t("empty.none")}
        action={
          member.role === "viewer" ? null : (
            <Button variant="slate" asChild>
              <Link to="/capture">{t("empty.action")}</Link>
            </Button>
          )
        }
      />
    );
  }

  // A filter is not a screen: back leaves the tab, and the page stays where it is.
  const show = (next: ReceiptsSearch) => void navigate({ search: next, replace: true, resetScroll: false });
  const type = (next: string) => {
    setText(next);
    show({ ...search, q: next.trim() || undefined });
  };
  const noMatch = search.q
    ? t("empty.noMatch", { search: search.q })
    : t(search.show === "unlinked" ? "empty.allLinked" : "empty.noneFiltered");

  return (
    <div className="grid gap-4">
      <SearchField label={t("search")} value={text} onChange={type} />
      <ChipGroup
        label={t("filter.label")}
        hideLabel
        layout="scroll"
        options={receiptFilters.map((value) => ({ value, label: t(`filter.${value}`) }))}
        value={search.show ?? "all"}
        onChange={(next) => show({ ...search, show: next === "all" ? undefined : next })}
      />
      {matches.length === 0 ? (
        <EmptyState
          message={noMatch}
          action={
            <Button
              variant="slate"
              onClick={() => {
                setText("");
                show({});
              }}
            >
              {t("filter.clear")}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-8 pt-2">
          {shown.map(({ month, items }) => (
            <ReceiptGroup key={month} title={monthTitle(month)}>
              {items.map((item) => (
                <ReceiptThumbnail key={item.receipt.id} item={item} />
              ))}
            </ReceiptGroup>
          ))}
        </div>
      )}
      {showMore ? <ShowMore key={shown.length} onShow={showMore} /> : null}
    </div>
  );
}
