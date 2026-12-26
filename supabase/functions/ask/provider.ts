import type { AskModel } from "./handleAsk.ts";

/**
 * The only file that knows which AI provider answers. None is chosen yet: question 5 in context/progress-tracker.md.
 * Until then this returns null, the function answers "not-ready", and Ask keeps to what the device can answer.
 *
 * To add one, read its current documentation first. It gets a system prompt, the lookups as JSON Schema and the
 * conversation, and returns `{ kind: "lookups", calls }` or `{ kind: "answer", answer }`. What it returns is checked.
 * Its secrets are LLM_PROVIDER, LLM_API_KEY and LLM_MODEL. Set a low limit for the length of an answer.
 */
export function openModel(_secret: (name: string) => string | undefined): AskModel | null {
  return null;
}
