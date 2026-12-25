import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { SignInScreen } from "@/screens/welcome/SignInScreen";

const searchSchema = z.object({
  form: z.enum(["create", "reset"]).optional().catch(undefined),
  /** Where to go afterwards: back to the invite code. */
  next: z.literal("join").optional().catch(undefined),
});

export const Route = createFileRoute("/sign-in")({ validateSearch: searchSchema, component: SignInRoute });

function SignInRoute() {
  const { form = "sign-in", next } = Route.useSearch();
  // A new form for each, so an error of one never shows on the other.
  return <SignInScreen key={form} form={form} joining={next === "join"} />;
}
