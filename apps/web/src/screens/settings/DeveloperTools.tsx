import type { Member } from "@listbud/domain";
import { Button, SectionHeading, SegmentedControl } from "@listbud/ui";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useFillWithSample } from "@/providers/DataProvider";
import { DevLinks } from "@/screens/not-built/DevLinks";
import { useSession } from "@/stores/session";

/** For developers, so its text is not translated. A release never shows it. */
export function DeveloperTools() {
  const fillWithSample = useFillWithSample();
  return (
    <section className="grid justify-items-start gap-3">
      <SectionHeading title="Developer tools" />
      {fillWithSample ? <FillButton fill={fillWithSample} /> : <SampleRole />}
      <DevLinks />
    </section>
  );
}

function SampleRole() {
  const role = useSession((state) => state.sampleRole);
  const setRole = useSession((state) => state.setSampleRole);
  return (
    <div className="w-full">
      <SegmentedControl<Member["role"]>
        label="Use the sample household as"
        options={[
          { value: "owner", label: "Owner" },
          { value: "member", label: "Member" },
          { value: "viewer", label: "Viewer" },
        ]}
        value={role}
        onChange={setRole}
      />
    </div>
  );
}

function FillButton({ fill }: { fill: () => Promise<void> }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const onClick = async () => {
    await fill();
    queryClient.clear();
    await navigate({ to: "/" });
  };
  return (
    <div className="grid justify-items-start gap-2">
      <Button variant="slate" size="sm" onClick={() => void onClick()}>
        Open the sample household
      </Button>
      <p className="text-caption text-mute">Your own household stays in the database, but the app will not show it.</p>
    </div>
  );
}
