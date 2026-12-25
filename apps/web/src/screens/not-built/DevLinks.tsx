import { Button } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { appEnv } from "@/lib/appEnv";

/** For developers, so its text is not translated. A release never shows it. */
export function DevLinks() {
  if (!appEnv.showDevScreens) return null;
  return (
    <nav aria-label="Developer screens" className="grid justify-items-start">
      <Button variant="link" asChild>
        <Link to="/dev/device">Device check</Link>
      </Button>
      <Button variant="link" asChild>
        <Link to="/dev/tokens">Tokens</Link>
      </Button>
      <Button variant="link" asChild>
        <Link to="/dev/gallery">Gallery</Link>
      </Button>
      <Button variant="link" asChild>
        <Link to="/dev/shell/$kind" params={{ kind: "form" }}>
          Shells
        </Link>
      </Button>
      <Button variant="link" asChild>
        <Link to="/dev/language">Language</Link>
      </Button>
    </nav>
  );
}
