import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { requireNotStarted } from "@/lib/requireStarted";
import { HouseholdSetupScreen } from "@/screens/welcome/HouseholdSetupScreen";

const searchSchema = z.object({ step: z.enum(["create", "join"]).optional().catch(undefined) });

export const Route = createFileRoute("/welcome/household")({
  validateSearch: searchSchema,
  beforeLoad: requireNotStarted,
  component: HouseholdSetupRoute,
});

function HouseholdSetupRoute() {
  const { step } = Route.useSearch();
  return <HouseholdSetupScreen step={step} />;
}
