import type { LocalDate } from "@listbud/domain";
import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";

type Params = { billId?: string; expenseId?: string };

/** The record that is open in the side panel, for the list beside it. */
export function useOpenRecord(name: keyof Params): { id: string | undefined; due: LocalDate | undefined } {
  const id = useRouterState({ select: ({ matches }) => (matches.at(-1)?.params as Params | undefined)?.[name] });
  const due = useRouterState({ select: ({ matches }) => (matches.at(-1)?.search as { due?: LocalDate })?.due });
  return { id, due };
}

/** The row that was open last. The keyboard goes on from there. */
export function useLastRow(openRowId: string | undefined): string | undefined {
  const [last, setLast] = useState(openRowId);
  useEffect(() => {
    if (openRowId) setLast(openRowId);
  }, [openRowId]);
  return openRowId ?? last;
}
