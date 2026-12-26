import type { LocalDate, Month } from "@listbud/domain";
import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

type Params = { billId?: string; expenseId?: string; receiptId?: string; categoryId?: string };

type Open = { id: string | undefined; due: LocalDate | undefined; month: Month | undefined };

/** The record that is open in the side panel, for the list beside it. */
export function useOpenRecord(name: keyof Params): Open {
  const id = useRouterState({ select: ({ matches }) => (matches.at(-1)?.params as Params | undefined)?.[name] });
  const due = useRouterState({ select: ({ matches }) => (matches.at(-1)?.search as Partial<Open>)?.due });
  const month = useRouterState({ select: ({ matches }) => (matches.at(-1)?.search as Partial<Open>)?.month });
  return { id, due, month };
}

/** The row that was open last. The keyboard goes on from there. */
export function useLastRow(openRowId: string | undefined): string | undefined {
  const [last, setLast] = useState(openRowId);
  useEffect(() => {
    if (openRowId) setLast(openRowId);
  }, [openRowId]);
  return openRowId ?? last;
}
