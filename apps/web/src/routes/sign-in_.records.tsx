import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { JoinStep } from "@/screens/welcome/JoinStep";
import { RecordsChoiceScreen } from "@/screens/welcome/RecordsChoiceScreen";

const searchSchema = z.object({ step: z.literal("join").optional().catch(undefined) });

export const Route = createFileRoute("/sign-in_/records")({ validateSearch: searchSchema, component: RecordsRoute });

function RecordsRoute() {
  const { step } = Route.useSearch();
  return step === "join" ? <JoinStep /> : <RecordsChoiceScreen />;
}
