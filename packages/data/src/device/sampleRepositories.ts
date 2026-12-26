import {
  type Conversation,
  conversationSchema,
  ok,
  type Reminder,
  type Result,
  reminderSchema,
  type SyncConflict,
} from "@listbud/domain";
import type { ConflictRepository, ConversationRepository, ReminderRepository } from "../repositories";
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

/** Sample data never syncs, so nothing can conflict yet. Item 61 adds one example. */
export function createSampleConflicts(): ConflictRepository {
  const none = async (): Promise<Result<void>> => notFound("[data/sample.conflicts]");
  return { list: async (): Promise<Result<SyncConflict[]>> => ok([]), keepTheirs: none, useMine: none };
}
