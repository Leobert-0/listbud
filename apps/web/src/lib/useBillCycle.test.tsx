import { createSampleRepositories, type Repositories } from "@listbud/data";
import { ok } from "@listbud/domain";
import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createQueryClient } from "@/providers/QueryProvider";
import { useSession } from "@/stores/session";
import { queryKeys } from "./queries";
import { useBillCycle } from "./useBillCycle";

const provided = vi.hoisted(() => ({ repositories: {} as Repositories }));
vi.mock("@/providers/DataProvider", () => ({ useRepositories: () => provided.repositories }));

const ensurePeriods = vi.fn(async (_today: string) => ok(0));
const queryClient = createQueryClient();
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-28T15:59:00Z") });
  const sample = createSampleRepositories({ seed: 1, today: "2026-12-28" }, async () => undefined);
  provided.repositories = { ...sample, bills: { ...sample.bills, ensurePeriods } };
  ensurePeriods.mockReset().mockResolvedValue(ok(0));
  queryClient.clear();
  useSession.setState({ sampleRole: "owner" });
});
afterEach(() => vi.useRealTimers());

it("plans at the start, and again when it is past midnight in Manila", async () => {
  renderHook(useBillCycle, { wrapper });
  await waitFor(() => expect(ensurePeriods).toHaveBeenCalledExactlyOnceWith("2026-12-28"));
  vi.setSystemTime(new Date("2026-12-28T16:00:00Z"));
  // What happens when someone opens the app again.
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
  await waitFor(() => expect(ensurePeriods).toHaveBeenLastCalledWith("2026-12-29"));
});

it("shows the bills again only when there are new ones", async () => {
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const { unmount } = renderHook(useBillCycle, { wrapper });
  await waitFor(() => expect(ensurePeriods).toHaveBeenCalledTimes(1));
  expect(invalidate).not.toHaveBeenCalled();
  unmount();
  ensurePeriods.mockResolvedValue(ok(2));
  renderHook(useBillCycle, { wrapper });
  await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["ledger"], refetchType: "active" }));
});

it("does not let a screen keep what it read before the new bills were there", async () => {
  let planned = false;
  ensurePeriods.mockImplementation(async () => {
    planned = true;
    return ok(1);
  });
  // The first load of the screen: it has read the old records, and is slow to give them.
  const load = vi.fn(async () => {
    const seen = planned ? "new" : "old";
    await new Promise((resolve) => setTimeout(resolve, 60));
    return seen;
  });
  const { result } = renderHook(
    () => {
      useBillCycle();
      return useQuery({ queryKey: queryKeys.ledger.bills("2026-12-28"), queryFn: load });
    },
    { wrapper },
  );
  await waitFor(() => expect(result.current.data).toBe("new"));
  expect(load).toHaveBeenCalledTimes(2);
});

it("leaves it to the others when a viewer uses the phone", async () => {
  useSession.setState({ sampleRole: "viewer" });
  renderHook(useBillCycle, { wrapper });
  await waitFor(() => expect(queryClient.getQueryData(["members"])).toBeDefined());
  expect(ensurePeriods).not.toHaveBeenCalled();
});
