import { Button } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { Section } from "./Section";

/** A shell fills the whole screen, so each one opens on its own page. */
export function ShellSection() {
  return (
    <Section title="Shells">
      <div className="grid justify-items-start">
        <Button variant="link" asChild>
          <Link to="/bills">Tab shell</Link>
        </Button>
        {(["form", "photo", "plain"] as const).map((kind) => (
          <Button key={kind} variant="link" asChild>
            <Link to="/dev/shell/$kind" params={{ kind }}>
              {`Shell: ${kind}`}
            </Link>
          </Button>
        ))}
      </div>
    </Section>
  );
}
