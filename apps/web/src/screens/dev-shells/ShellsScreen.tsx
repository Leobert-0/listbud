import type { Member } from "@listbud/domain";
import { Button, Field, Input, Logo, SegmentedControl, toast } from "@listbud/ui";
import { Link } from "@tanstack/react-router";
import { RotateCw, Search } from "lucide-react";
import { useState } from "react";
import { ActionBand } from "@/layout/ActionBand";
import { PhotoShell } from "@/layout/PhotoShell";
import { PlainShell } from "@/layout/PlainShell";
import { StackShell } from "@/layout/StackShell";
import { UnsavedChangesGuard } from "@/layout/UnsavedChangesGuard";
import { useGoBack } from "@/lib/useGoBack";
import { useSession } from "@/stores/session";

const kinds = ["form", "photo", "plain"] as const;
type ShellKind = (typeof kinds)[number];
export const isShellKind = (kind: string): kind is ShellKind => kinds.some((known) => known === kind);

/** For developers, so its text is not translated. The tab shell is every tab screen. */
export function ShellsScreen({ kind }: { kind: ShellKind }) {
  if (kind === "photo") return <PhotoDemo />;
  if (kind === "plain") return <PlainDemo />;
  return <FormDemo />;
}

function FormDemo() {
  const role = useSession((state) => state.sampleRole);
  const setRole = useSession((state) => state.setSampleRole);
  const goBack = useGoBack();
  const [name, setName] = useState("");
  const [saved, setSaved] = useState(false);
  return (
    <StackShell
      title="A form"
      footer={
        <ActionBand>
          <Button
            variant="primary"
            className="w-full"
            onClick={() => {
              setSaved(true);
              toast.success("Saved");
            }}
          >
            Save
          </Button>
        </ActionBand>
      }
    >
      <UnsavedChangesGuard when={name !== "" && !saved} />
      <Field label="Name" helper="Type here, then go back: the app asks first.">
        {(control) => (
          <Input
            {...control}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setSaved(false);
            }}
          />
        )}
      </Field>
      <SegmentedControl<Member["role"]>
        label="Use the app as"
        options={[
          { value: "owner", label: "Owner" },
          { value: "member", label: "Member" },
          { value: "viewer", label: "Viewer" },
        ]}
        value={role}
        onChange={setRole}
      />
      <div className="grid justify-items-start">
        <Button variant="link" asChild>
          <Link to="/dev/shell/$kind" params={{ kind: "photo" }}>
            Photo shell
          </Link>
        </Button>
        <Button variant="link" asChild>
          <Link to="/dev/shell/$kind" params={{ kind: "plain" }}>
            Plain shell
          </Link>
        </Button>
        <Button variant="link" onClick={() => goBack()}>
          Back
        </Button>
      </div>
    </StackShell>
  );
}

function PhotoDemo() {
  return (
    <PhotoShell
      title="Photo"
      photo={
        <div className="grid h-full max-h-full w-48 place-items-center rounded-lg bg-surface text-ink">Receipt</div>
      }
      controls={[
        { name: "Zoom", icon: Search },
        { name: "Rotate", icon: RotateCw },
      ].map(({ name, icon: Icon }) => (
        <button key={name} type="button" className="grid justify-items-center gap-1 text-caption text-on-dark">
          <span className="grid size-12 place-items-center rounded-full border border-slate-edge bg-slate">
            <Icon aria-hidden className="size-6" />
          </span>
          {name}
        </button>
      ))}
      footer={<Button variant="primary-on-dark">Use photo</Button>}
    />
  );
}

function PlainDemo() {
  return (
    <PlainShell
      actions={
        <>
          <Button variant="primary" className="w-full">
            Start on this device
          </Button>
          <Button variant="link">Sign in</Button>
        </>
      }
    >
      <Logo label="ListBud" />
      <h1 className="text-heading-lg">Know what's due, what's paid and where the money went.</h1>
    </PlainShell>
  );
}
