import "fake-indexeddb/auto";
import { createLocalRepositories, type ListBudDb, loadSampleHousehold, openDb } from "@listbud/data";
import { newId } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import { toast } from "@listbud/ui";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { openApp, openLocalApp } from "./openApp";

let db: ListBudDb;
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T04:00:00Z") });
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  useSession.setState({ sampleRole: "owner", signedIn: false, tabSearch: {}, rowsShown: {} });
  usePreferences.setState({ started: true, language: "en", detailsOpen: {} });
  await initI18n("en");
  db = openDb(`test-${newId()}`);
});
afterEach(async () => {
  toast.dismiss();
  vi.useRealTimers();
  await db.delete();
});

/** blob.text() drops the byte order mark, which has to be there. */
const textOf = async (blob: Blob | undefined) =>
  new TextDecoder("utf-8", { ignoreBOM: true }).decode(await blob?.arrayBuffer());
const exportButton = () => screen.findByRole("button", { name: "Export" });
const emptyHousehold = () => createLocalRepositories(db).households.create({ name: "New phone", displayName: "Ana" });
/** The backup of the sample household, as a file. */
async function sampleBackup(): Promise<File> {
  const other = openDb(`test-${newId()}`);
  await loadSampleHousehold(other, { seed: 1, today: "2026-12-25" });
  const made = await createLocalRepositories(other).backups.create(new Date());
  await other.delete();
  if (!made.ok) throw new Error(made.error.messageKey);
  return new File([JSON.stringify(made.data)], "listbud-backup-2026-12-25.json");
}

describe("export", () => {
  it("opens from Settings and makes a spreadsheet of this month", async () => {
    const { user, share, path } = openApp("/settings");
    await user.click(await screen.findByRole("button", { name: "Export" }));
    await waitFor(() => expect(path()).toBe("/export"));
    await user.click(await exportButton());
    await waitFor(() => expect(share.shared()).toHaveLength(1));
    const [file] = share.shared();
    expect(file?.name).toBe("listbud-2026-12-01-to-2026-12-25.csv");
    const [header, ...rows] = (await textOf(file?.blob)).trimEnd().split("\r\n");
    expect(header).toBe("\uFEFFDate,Type,Category,Name,Amount,Paid with,Paid by,Reference number,Note");
    expect(rows.length).toBeGreaterThan(5);
    expect(rows.every((row) => row.startsWith("2026-12-"))).toBe(true);
    expect(rows.find((row) => row.includes("Suki Supermarket"))).toMatch(
      /^2026-12-\d\d,Expense,Groceries,Suki Supermarket,\d+\.\d\d,/,
    );
  });

  it("says when there is nothing on these days", async () => {
    const { user, share } = openApp("/export");
    fireEvent.change(await screen.findByLabelText("From"), { target: { value: "2020-01-01" } });
    fireEvent.change(screen.getByLabelText("To"), { target: { value: "2020-01-31" } });
    await user.click(await exportButton());
    await screen.findByText("There are no payments or expenses on these days");
    expect(share.shared()).toHaveLength(0);
  });

  it("sends a viewer to Home", async () => {
    useSession.setState({ sampleRole: "viewer" });
    const { path } = openApp("/export");
    await waitFor(() => expect(path()).toBe("/"));
  });
});

describe("a backup", () => {
  it("can be made, and restored on an empty phone", async () => {
    await emptyHousehold();
    const { user, documents, share, path } = openLocalApp(db, "/export");
    documents.open.mockResolvedValueOnce(await sampleBackup());
    await user.click(await screen.findByRole("button", { name: "Restore a backup" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Restore Reyes household?" }));
    dialog.getByText("Today");
    await user.click(dialog.getByRole("button", { name: "Restore a backup" }));
    await screen.findByRole("heading", { name: "Reyes household" });
    expect(path()).toBe("/");
    expect(await db.expenses.count()).toBeGreaterThan(5);
    // The photos of the sample household were never on this phone.
    expect(await db.receipts.count()).toBe(0);
    expect(share.shared()).toHaveLength(0);
  });

  it("keeps the empty household when the person cancels", async () => {
    await emptyHousehold();
    const { user, documents } = openLocalApp(db, "/export");
    documents.open.mockResolvedValueOnce(await sampleBackup());
    await user.click(await screen.findByRole("button", { name: "Restore a backup" }));
    await user.click(await screen.findByRole("button", { name: "Cancel" }));
    expect((await db.households.toArray()).map(({ name }) => name)).toEqual(["New phone"]);
  });

  it("refuses a file that is something else", async () => {
    await emptyHousehold();
    const { user, documents } = openLocalApp(db, "/export");
    documents.open.mockResolvedValueOnce(new File(["not a backup"], "photo.json"));
    await user.click(await screen.findByRole("button", { name: "Restore a backup" }));
    await screen.findByText(/^This file is not a ListBud backup/);
  });

  it("does not ask for a file when there are records already", async () => {
    await loadSampleHousehold(db, { seed: 1, today: "2026-12-25" });
    const { user, documents } = openLocalApp(db, "/export");
    await user.click(await screen.findByRole("button", { name: "Restore a backup" }));
    await screen.findByText(/^A backup can only go into an empty household/);
    expect(documents.open).not.toHaveBeenCalled();
  });

  it("is one file with every record", async () => {
    await loadSampleHousehold(db, { seed: 1, today: "2026-12-25" });
    const { user, share } = openLocalApp(db, "/export");
    await user.click(await screen.findByRole("radio", { name: "Backup file" }));
    await user.click(await exportButton());
    await waitFor(() => expect(share.shared()).toHaveLength(1));
    const [file] = share.shared();
    expect(file?.name).toBe("listbud-backup-2026-12-25.json");
    const { records } = JSON.parse(await textOf(file?.blob));
    expect(records.payments).toHaveLength(await db.payments.count());
    expect(records.billPeriods).toHaveLength(await db.billPeriods.count());
  });
});
