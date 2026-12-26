import { filterReceipts, receiptMonths } from "@listbud/ledger";
import { Button, ChipGroup, EmptyState, ErrorNote, ReceiptGroup, SearchField, ShowMore } from "@listbud/ui";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useCurrentMember } from "@/lib/queries";
import { useReceiptItems } from "@/lib/receiptQueries";
import { useListParts } from "@/lib/useListParts";
import { useMonthTitle } from "@/lib/useMonthTitle";
import { useOpenRecord } from "@/lib/useOpenRecord";
import { useTabSearch } from "@/lib/useTabSearch";
import { useToday } from "@/lib/useToday";
import { ReceiptsSkeleton } from "./ReceiptsSkeleton";
import { ReceiptThumbnail } from "./ReceiptThumbnail";
import { type ReceiptsSearch, receiptFilters } from "./receiptFilter";

/** M-14, and W-05 */
export function ReceiptsScreen() {
  const { t } = useTranslation(["receipts", "errors"]);
  const search = useTabSearch("/receipts");
  const navigate = useNavigate();
  // The address follows the letters a moment later, so the field keeps its own text.
  const [text, setText] = useState(search.q ?? "");
  const { query, items: all } = useReceiptItems();
  const monthTitle = useMonthTitle(useToday());
  const member = useCurrentMember();
  const { id: openId } = useOpenRecord("receiptId");
  const matches = filterReceipts(all, { show: search.show, search: search.q });
  const { shown, showMore } = useListParts(receiptMonths(matches), {
    list: "receipts",
    of: JSON.stringify(search),
    rowsIn: ({ items }) => items.length,
  });

  if (query.isError) return <ErrorNote message={t(query.error.messageKey)} onRetry={() => void query.refetch()} />;
  if (query.isPending || !member) return <ReceiptsSkeleton />;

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
  const show = (next: ReceiptsSearch) =>
    void navigate({ to: "/receipts", search: next, replace: true, resetScroll: false });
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
                <ReceiptThumbnail
                  key={item.receipt.id}
                  item={item}
                  isOpen={item.receipt.id === openId}
                  onPress={() =>
                    void navigate({
                      to: "/receipts/$receiptId",
                      params: { receiptId: item.receipt.id },
                      replace: openId !== undefined,
                    })
                  }
                />
              ))}
            </ReceiptGroup>
          ))}
        </div>
      )}
      {showMore ? <ShowMore key={shown.length} onShow={showMore} /> : null}
    </div>
  );
}
