import type { DeviceHousehold, Inbox, Outbox, PhotoQueue } from "@listbud/data";
import type { AppError, Result } from "@listbud/domain";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { HouseholdClient } from "./households";
import { type PhotoStore, sendPhotos } from "./photos";
import { pullChanges } from "./pull";
import { pushChanges } from "./push";
import type { RunResult } from "./runner";

type Parts = {
  supabase: SupabaseClient;
  households: HouseholdClient;
  device: DeviceHousehold;
  outbox: Outbox;
  inbox: Inbox;
  queue: PhotoQueue;
  photos: PhotoStore;
  /** False on mobile data, when the person wants to send photos on Wi-Fi only. */
  mayUpload: () => Promise<boolean>;
  userId: () => Promise<string | null>;
  /** The screens have to read again. Once for each run, and only when something is different. */
  onChanged: () => void;
};

function orStop<T>(result: Result<T, AppError>): T {
  if (!result.ok) throw result.error;
  return result.data;
}

/**
 * One run: who is in the household, what waits here, what is new there, and then the photos, which take longest.
 * Null when there is nothing to sync.
 */
export async function syncOnce(parts: Parts): Promise<RunResult | null> {
  const { supabase, households, device, outbox, inbox, onChanged } = parts;
  const user = await parts.userId();
  const here = orStop(await device.current());
  // Before the first sign-in, nobody agreed that these records go anywhere.
  if (user === null || !here || here.household.createdBy === null) return null;
  const online = orStop(await households.list(user)).find(({ household }) => household.id === here.household.id);
  if (!online) {
    // Somebody who was in it is out now. Another account of the family may only be signed in on the wrong phone.
    if (here.me?.userId === user) orStop(await device.noteRemoval());
    return null;
  }

  let changed = orStop(await device.keep(online, user));
  const note = () => {
    changed = true;
  };
  try {
    // Sending first: the person's own changes must arrive before newer versions are taken over.
    const { pushed, failed } = await pushChanges({ supabase, outbox, now: () => new Date(), onReplaced: note });
    const pulled = await pullChanges({ supabase, inbox, householdId: here.household.id, onChanged: note });
    // The screens do not wait for the photos.
    if (changed) onChanged();
    changed = false;
    const sent = await sendPhotos({ ...parts, householdId: here.household.id });
    const retryAt = sent.hasMore ? new Date() : await outbox.nextRetry();
    if (!sent.hasMore) await outbox.finished(new Date());
    return { pushed: pushed + sent.sent, pulled, failed: failed + sent.failed, retryAt };
  } finally {
    // Also when the connection was lost half way.
    if (changed) onChanged();
  }
}
