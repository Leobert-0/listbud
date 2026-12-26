import "fake-indexeddb/auto";
import { createLocalRepositories, type ListBudDb, openDb } from "@listbud/data";
import { err, newId, ok } from "@listbud/domain";
import { initI18n } from "@listbud/i18n";
import { createMemoryHistory } from "@tanstack/react-router";
import { act, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { createFakeCloud } from "./fakeCloud";
import { openAppWith } from "./openApp";

let db: ListBudDb;
const id = newId();
beforeEach(async () => {
  window.scrollTo = vi.fn() as typeof window.scrollTo;
  URL.createObjectURL = vi.fn(() => "blob:photo");
  URL.revokeObjectURL = vi.fn();
  useSession.setState({ sampleRole: "owner", account: { userId: "account", email: "ana@example.com" }, tabSearch: {} });
  usePreferences.setState({ started: true, language: "en" });
  await initI18n("en");
  db = openDb(`other-phone-${newId()}`);
  const records = createLocalRepositories(db);
  await records.households.create({ name: "Reyes", displayName: "Ana" });
  const facts = { kind: "purchase" as const, linkedTo: null, mimeType: "image/jpeg" as const, sizeBytes: 5 };
  await records.receipts.create({ ...facts, id, width: 600, height: 900, capturedAt: "2026-12-25T04:00:00.000Z" });
  // As it comes from the server: the record without its photo.
  await db.receipts.update(id, { uploadStatus: "uploaded" });
});
afterEach(() => db.delete());

const open = (cloud = createFakeCloud()) => ({
  cloud,
  ...openAppWith(createMemoryHistory({ initialEntries: [`/receipts/${id}`] }), { db, cloud }),
});
const photo = () => screen.findByAltText<HTMLImageElement>("Photo of the receipt");

describe("a photo that another phone took", () => {
  it("is fetched once, and then it is on this phone", async () => {
    const cloud = createFakeCloud();
    cloud.fetchPhoto.mockResolvedValue(ok(new Blob(["photo"], { type: "image/jpeg" })));
    const first = open(cloud);
    expect((await photo()).src).toBe("blob:photo");
    expect(cloud.fetchPhoto).toHaveBeenCalledWith(expect.objectContaining({ id }), "full");
    expect(cloud.fetchPhoto).toHaveBeenCalledTimes(1);
    first.unmount();
  });

  it("shows by itself when the connection is back", async () => {
    const cloud = createFakeCloud();
    const offline = { code: "offline", messageKey: "errors:files.needsConnection", context: "test" } as const;
    cloud.fetchPhoto.mockResolvedValue(err(offline));
    const { network } = open(cloud);
    act(() => network.set({ connected: false, connection: "none" }));
    await screen.findByText("This photo shows when you have a connection");
    cloud.fetchPhoto.mockResolvedValue(ok(new Blob(["photo"], { type: "image/jpeg" })));
    act(() => network.set({ connected: true, connection: "wifi" }));
    await photo();
  });

  it("says that it was not sent yet", async () => {
    open();
    await screen.findByText("This photo is still on the phone that took it");
    await waitFor(() => expect(screen.queryByRole("button", { name: "Share" })).toBeNull());
  });

  it("is not looked for without an account", async () => {
    useSession.setState({ account: null });
    const { cloud } = open();
    await screen.findByText("This photo is not on this device");
    expect(cloud.fetchPhoto).not.toHaveBeenCalled();
  });
});
