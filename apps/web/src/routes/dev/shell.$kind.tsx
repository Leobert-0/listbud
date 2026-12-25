import { createFileRoute, notFound } from "@tanstack/react-router";
import { requireDevScreens } from "@/lib/requireDevScreens";
import { isShellKind, ShellsScreen } from "@/screens/dev-shells/ShellsScreen";

export const Route = createFileRoute("/dev/shell/$kind")({
  beforeLoad: ({ params }) => {
    requireDevScreens();
    if (!isShellKind(params.kind)) throw notFound();
  },
  component: ShellRoute,
});

function ShellRoute() {
  const { kind } = Route.useParams();
  return isShellKind(kind) ? <ShellsScreen kind={kind} /> : null;
}
