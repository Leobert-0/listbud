import { Button } from "@listbud/ui";
import { ArrowRight, Pencil, Plus, Search } from "lucide-react";
import { useState } from "react";

const SAVE_MS = 1500;

export function ButtonSection() {
  const [saving, setSaving] = useState(false);
  const save = () => {
    setSaving(true);
    setTimeout(() => setSaving(false), SAVE_MS);
  };

  return (
    <>
      <div className="grid justify-items-start gap-3">
        <Button variant="primary" icon={<Plus aria-hidden className="size-5" />} loading={saving} onClick={save}>
          Save bill
        </Button>
        <Button variant="slate" loading={saving} onClick={save}>
          Record payment
        </Button>
        <Button variant="danger" loading={saving} onClick={save}>
          Delete bill
        </Button>
        <Button variant="link">
          See all bills
          <ArrowRight aria-hidden className="size-5 text-arrow-green" />
        </Button>
        <Button variant="icon" aria-label="Edit">
          <Pencil aria-hidden />
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="slate" size="sm">
          Small
        </Button>
        <Button variant="danger" size="sm">
          Small
        </Button>
        <Button variant="link" size="sm">
          Small link
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="primary" disabled>
          Disabled
        </Button>
        <Button variant="slate" disabled>
          Disabled
        </Button>
        <Button variant="danger" disabled>
          Disabled
        </Button>
        <Button variant="link" disabled>
          Disabled
        </Button>
        <Button variant="icon" aria-label="Edit" disabled>
          <Pencil aria-hidden />
        </Button>
      </div>
      <Button variant="slate" className="w-full">
        Itala ang bayad para sa kuryente ngayong buwan
      </Button>
      <div className="on-dark grid justify-items-start gap-3 rounded-lg bg-navy p-4">
        <Button variant="primary-on-dark" loading={saving} onClick={save}>
          Use photo
        </Button>
        <Button variant="slate-on-dark">Record payment</Button>
        <Button variant="icon-on-dark" aria-label="Search">
          <Search aria-hidden />
        </Button>
        <Button variant="primary-on-dark" disabled>
          Disabled
        </Button>
        <Button variant="slate-on-dark" disabled>
          Disabled
        </Button>
        <Button variant="icon-on-dark" aria-label="Search" disabled>
          <Search aria-hidden />
        </Button>
      </div>
    </>
  );
}
