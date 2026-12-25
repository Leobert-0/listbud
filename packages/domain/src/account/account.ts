import { z } from "zod";
import { message } from "../message";

export const PASSWORD_MIN_LENGTH = 8;

const emailSchema = z
  .string()
  .trim()
  .pipe(z.email(message("errors:email.invalid")));

/** An old password may be shorter than the rule for new ones, so only the server can judge it. */
export const signInInputSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, message("errors:password.required")),
});
export const createAccountInputSchema = z.object({
  email: emailSchema,
  password: z.string().min(PASSWORD_MIN_LENGTH, message("errors:password.tooShort")),
});
export const resetPasswordInputSchema = z.object({ email: emailSchema });

export type AccountInput = z.infer<typeof signInInputSchema>;
