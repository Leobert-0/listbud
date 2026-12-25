import { Link } from "@tanstack/react-router";
import { appEnv } from "@/lib/appEnv";

/** A plain page that proves the app runs. Item 15 replaces it. */
export function HomeScreen() {
  return (
    <main className="min-h-dvh bg-canvas p-4 pt-[calc(env(safe-area-inset-top)+16px)] text-ink">
      <h1 className="text-heading-lg">HomeLedger</h1>
      <p className="text-body">₱2,450.75</p>
      {appEnv.showDevScreens && (
        <Link to="/dev/device" className="inline-flex min-h-12 items-center text-button text-ink-muted">
          Device check
        </Link>
      )}
    </main>
  );
}
