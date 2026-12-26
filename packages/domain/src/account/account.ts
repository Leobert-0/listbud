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

/** People type it from an email, sometimes with a space in the middle. */
const emailCodeSchema = z
  .string()
  .transform((code) => code.replaceAll(/\s/g, ""))
  .pipe(z.string().regex(/^\d{6}$/, message("errors:emailCode.invalid")));
export const confirmEmailInputSchema = z.object({ code: emailCodeSchema });
export const newPasswordInputSchema = z.object({
  code: emailCodeSchema,
  password: z.string().min(PASSWORD_MIN_LENGTH, message("errors:password.tooShort")),
});

export type AccountInput = z.infer<typeof signInInputSchema>;
