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
});
