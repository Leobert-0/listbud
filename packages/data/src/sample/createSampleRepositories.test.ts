import { describe, expect, it, vi } from "vitest";
import { CONTRACT_TODAY, describeRepositories } from "../repositoryContract";
import { createSampleRepositories } from "./createSampleRepositories";

const seed = { seed: 1, today: CONTRACT_TODAY };

describeRepositories("sample", async () => createSampleRepositories(seed, async () => undefined));

describe("createSampleRepositories", () => {
  it("waits before every answer, so loading states are visible", async () => {
    const wait = vi.fn(async () => undefined);
    const { bills } = createSampleRepositories(seed, wait);
    await bills.list();
    await bills.ensurePeriods(CONTRACT_TODAY);
    expect(wait).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["keepTheirs", 739_25],
    ["useMine", 824_25],
  ] as const)("settles the expense that two phones changed with %s", async (choice, amount) => {
    const { conflicts, expenses } = createSampleRepositories({ seed: 1, today: "2026-12-25" }, async () => undefined);
    const listed = await conflicts.list();
    const conflict = listed.ok ? listed.data[0] : undefined;
    expect(await conflicts[choice](conflict?.id ?? "")).toEqual({ ok: true, data: undefined });
    expect(await expenses.get(conflict?.entityId ?? "")).toMatchObject({ data: { amountCentavos: amount } });
    expect(await conflicts.list()).toEqual({ ok: true, data: [] });
  });
});
