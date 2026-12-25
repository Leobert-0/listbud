import type { ErrorKey } from "@listbud/i18n";

/** The text of a schema error is a translation key, and a key that does not exist is a type error. */
export const message = (error: ErrorKey): { error: ErrorKey } => ({ error });
