import {
  type Conversation,
  conversationSchema,
  type Expense,
  ok,
  type Reminder,
  type Result,
  reminderSchema,
  type SyncConflict,
} from "@listbud/domain";
import type { ConflictRepository, ConversationRepository, ReminderRepository } from "../repositories";
import type { SampleStore } from "../sample/sampleStore";
import { notFound, validate } from "../validate";

/** Records that never leave the device, so they have no household and no revision. */

export function createSampleReminders(): ReminderRepository {
  let reminders: Reminder[] = [];
  return {
    list: async () => ok([...reminders]),
    async replaceAll(inputs) {
      const last = Math.max(0, ...reminders.map(({ id }) => id));
      const numbered = inputs.map((input, index) => ({ ...input, id: last + index + 1 }));
      const checked = validate(reminderSchema.array(), numbered, "[data/sample.reminders.replaceAll]");
      if (!checked.ok) return checked;
      reminders = checked.data.sort((a, b) => a.fireAt.localeCompare(b.fireAt));
      return ok([...reminders]);
    },
  };
}

export function createSampleConversations(): ConversationRepository {
  const conversations = new Map<string, Conversation>();
  return {
    list: async () => ok([...conversations.values()]),
    async get(id) {
      const found = conversations.get(id);
      return found ? ok(found) : notFound("[data/sample.conversations.get]");
    },
    async save(conversation) {
      const checked = validate(conversationSchema, conversation, "[data/sample.conversations.save]");
      if (checked.ok) conversations.set(checked.data.id, checked.data);
      return checked;
    },
    remove: async (id) => (conversations.delete(id) ? ok(undefined) : notFound("[data/sample.conversations.remove]")),
  };
}

/** The sample household never syncs. It has one example, about an expense, to settle. */
export function createSampleConflicts({ conflicts, expenses }: SampleStore): ConflictRepository {
  const isHere = ({ entityId }: SyncConflict) => expenses.find(entityId).ok;
  const settle = (id: string): Result<SyncConflict> => {
    const found = conflicts.get(id);
    if (!found || !isHere(found)) return notFound("[data/sample.conflicts]");
    conflicts.delete(id);
    return ok(found);
  };
  return {
    list: async () => ok([...conflicts.values()].filter(isHere)),
    async keepTheirs(id) {
      const settled = settle(id);
      return settled.ok ? ok(undefined) : settled;
    },
    async useMine(id) {
      const settled = settle(id);
      if (!settled.ok) return settled;
      const saved = expenses.save(settled.data.mine as Expense);
      return saved.ok ? ok(undefined) : saved;
    },
  };
}
