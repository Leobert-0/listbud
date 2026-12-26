import { ArrowDown, ArrowUp } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useState } from "react";
import { cn } from "../../lib/cn";

export type Column<Row> = {
  id: string;
  header: string;
  /** Amounts go to the end, so their digits line up. */
  align?: "start" | "end";
  /** A column without this cannot be sorted. */
  sortBy?: (row: Row) => string | number;
  cell: (row: Row) => ReactNode;
  /** The cell in the total row. */
  total?: ReactNode;
};

type Sort = { columnId: string; direction: "ascending" | "descending" };

type Props<Row> = {
  /** What the table lists, for screen readers. */
  label: string;
  columns: readonly Column<Row>[];
  rows: readonly Row[];
  rowId: (row: Row) => string;
  selectedId?: string | null;
  onSelect?: (row: Row) => void;
  initialSort?: Sort;
  /** The first of a long list. The headings still sort all of it. */
  rowsShown?: number;
  /** The row that the keyboard starts from, such as the one that was open before. */
  startId?: string | null | undefined;
  /** A `tr` at the top with a field for each column, for adding a record. */
  entry?: ReactNode;
};

/** Wide screens only. The up and down arrows move between rows, and Enter opens one. */
export function DataTable<Row>({
  label,
  columns,
  rows,
  rowId,
  selectedId,
  onSelect,
  initialSort,
  rowsShown,
  startId,
  entry,
}: Props<Row>) {
  const [sort, setSort] = useState<Sort | null>(initialSort ?? null);
  // Tab comes back to the row where the keyboard was.
  const [currentId, setCurrentId] = useState(startId);
  const sorted = sortRows(rows, columns, sort).slice(0, rowsShown);
  const isShown = (id: string | null | undefined) => sorted.some((row) => rowId(row) === id);
  const focusableId = [currentId, selectedId].find(isShown) ?? (sorted[0] && rowId(sorted[0]));
  const hasTotal = columns.some((column) => column.total !== undefined);

  const toggle = (columnId: string) =>
    setSort((current) => ({
      columnId,
      direction: current?.columnId === columnId && current.direction === "ascending" ? "descending" : "ascending",
    }));

  return (
    <div className="relative overflow-x-auto rounded-lg bg-surface">
      <table aria-label={label} className="w-full border-collapse text-left text-body text-ink">
        <thead>
          <tr className="border-b border-hairline">
            {columns.map((column) => {
              const direction = sort?.columnId === column.id ? sort.direction : undefined;
              const Arrow = direction === "descending" ? ArrowDown : ArrowUp;
              return (
                <th
                  key={column.id}
                  scope="col"
                  aria-sort={direction}
                  className={cn("px-4 text-caption font-medium", column.align === "end" && "text-right")}
                >
                  {column.sortBy ? (
                    <button
                      type="button"
                      onClick={() => toggle(column.id)}
                      className="inline-flex min-h-12 min-w-12 items-center gap-1 focus-visible:-outline-offset-2"
                    >
                      {column.header}
                      <Arrow aria-hidden className={cn("size-4", !direction && "invisible")} />
                    </button>
                  ) : (
                    column.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {entry}
          {sorted.map((row) => {
            const id = rowId(row);
            return (
              <tr
                key={id}
                aria-current={id === selectedId || undefined}
                {...(onSelect
                  ? {
                      tabIndex: id === focusableId ? 0 : -1,
                      onFocus: () => setCurrentId(id),
                      onClick: () => onSelect(row),
                      onKeyDown: (event) => moveOrOpen(event, () => onSelect(row)),
                    }
                  : {})}
                className={cn(
                  "h-14 border-b border-hairline last:border-b-0 focus-visible:-outline-offset-2",
                  onSelect && "cursor-pointer hover:bg-canvas",
                  id === selectedId && "bg-canvas",
                )}
              >
                {columns.map((column) => (
                  <td key={column.id} className={cn("px-4 py-2", column.align === "end" && "text-right tabular")}>
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
        {hasTotal ? (
          <tfoot>
            <tr className="h-14 border-t border-slate-edge font-medium">
              {columns.map((column) => (
                <td key={column.id} className={cn("px-4 py-2", column.align === "end" && "text-right tabular")}>
                  {column.total}
                </td>
              ))}
            </tr>
          </tfoot>
        ) : null}
      </table>
    </div>
  );
}

function sortRows<Row>(rows: readonly Row[], columns: readonly Column<Row>[], sort: Sort | null): readonly Row[] {
  const sortBy = columns.find((column) => column.id === sort?.columnId)?.sortBy;
  if (!sort || !sortBy) return rows;
  const sign = sort.direction === "ascending" ? 1 : -1;
  return rows.toSorted((a, b) => {
    const [left, right] = [sortBy(a), sortBy(b)];
    if (typeof left === "number" && typeof right === "number") return sign * (left - right);
    return sign * String(left).localeCompare(String(right));
  });
}

function moveOrOpen(event: KeyboardEvent<HTMLTableRowElement>, open: () => void) {
  // A button inside a cell keeps its own keys.
  if (event.target !== event.currentTarget) return;
  const next = {
    ArrowDown: event.currentTarget.nextElementSibling,
    ArrowUp: event.currentTarget.previousElementSibling,
  }[event.key];
  if (event.key === "Enter") open();
  // The entry row has fields, and is not one to open.
  else if (next instanceof HTMLElement && next.hasAttribute("tabindex")) next.focus();
  else return;
  event.preventDefault();
}
