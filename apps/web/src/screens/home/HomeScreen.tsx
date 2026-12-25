import { Link } from "@tanstack/react-router";
import { appEnv } from "@/lib/appEnv";
import { NotBuiltNote } from "@/screens/not-built/NotBuilt";

/** Item 15 replaces this. The links are for developers. */
export function HomeScreen() {
  return (
    <>
      <NotBuiltNote />
      {appEnv.showDevScreens && (
        <nav className="grid justify-items-start">
          <Link to="/dev/device" className="inline-flex min-h-12 items-center text-button text-ink-muted">
            Device check
          </Link>
          <Link to="/dev/tokens" className="inline-flex min-h-12 items-center text-button text-ink-muted">
            Tokens
          </Link>
          <Link to="/dev/gallery" className="inline-flex min-h-12 items-center text-button text-ink-muted">
            Gallery
          </Link>
          <Link
            to="/dev/shell/$kind"
            params={{ kind: "form" }}
            className="inline-flex min-h-12 items-center text-button text-ink-muted"
          >
            Shells
          </Link>
          <Link to="/dev/language" className="inline-flex min-h-12 items-center text-button text-ink-muted">
            Language
          </Link>
        </nav>
      )}
    </>
  );
}
