import { conversationSchema, reminderSchema } from "@listbud/domain";
import type { ListBudDb } from "../db";
import { attempt, dataOf } from "../local/attempt";
import type { ConflictRepository, ConversationRepository, ReminderRepository } from "../repositories";
import { notFound, validate } from "../validate";

/** Records that never leave the device, so they have no outbox entries. */

export function createLocalReminders(db: ListBudDb): ReminderRepository {
  const list = () => db.reminders.orderBy("fireAt").toArray();
  return {
    list: () => attempt("[data/reminders.list]", list),
    replaceAll: (inputs) =>
      attempt("[data/reminders.replaceAll]", async () => {
        return db.transaction("rw", db.reminders, async () => {
          const last = (await db.reminders.orderBy("id").last())?.id ?? 0;
          const numbered = inputs.map((input, index) => ({ ...input, id: last + index + 1 }));
          const reminders = dataOf(validate(reminderSchema.array(), numbered, "[data/reminders.replaceAll]"));
          await db.reminders.clear();
          await db.reminders.bulkAdd(reminders);
          return list();
        });
      }),
  };
}

export function createLocalConversations(db: ListBudDb): ConversationRepository {
  const find = async (id: string) => (await db.conversations.get(id)) ?? dataOf(notFound("[data/conversations.find]"));
  return {
    list: () => attempt("[data/conversations.list]", () => db.conversations.toArray()),
    get: (id) => attempt("[data/conversations.get]", () => find(id)),
    save: (conversation) =>
      attempt("[data/conversations.save]", async () => {
        const checked = dataOf(validate(conversationSchema, conversation, "[data/conversations.save]"));
        await db.conversations.put(checked);
        return checked;
      }),
    remove: (id) =>
      attempt("[data/conversations.remove]", () =>
        db.transaction("rw", db.conversations, async () => {
          await find(id);
          await db.conversations.delete(id);
        }),
      ),
  };
}

/** Only sync makes conflicts. Settling one arrives with it, in Phase 9. */
export function createLocalConflicts(db: ListBudDb): ConflictRepository {
  const notYet = () => attempt("[data/conflicts]", async () => dataOf<void>(notFound("[data/conflicts]")));
  return {
    list: () => attempt("[data/conflicts.list]", () => db.conflicts.orderBy("createdAt").toArray()),
    keepTheirs: notYet,
    useMine: notYet,
  };
}
