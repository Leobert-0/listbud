import { FileUp } from "lucide-react";
import { useState } from "react";
import { cn } from "../../lib/cn";

type Props = {
  /** "Drop a photo or a PDF here" */
  label: string;
  /** "Choose a file", for the keyboard and for people who do not drag. */
  action: string;
  /** Like the accept of a file input. */
  accept: string;
  onFile: (file: File) => void;
};

/** For wide screens. The whole area opens the file window as well. */
export function FileDrop({ label, action, accept, onFile }: Props) {
  const [over, setOver] = useState(false);
  const take = (files: FileList | null) => {
    const file = files?.[0];
    if (file) onFile(file);
  };
  return (
    <label
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        take(event.dataTransfer.files);
      }}
      className={cn(
        "grid min-h-40 cursor-pointer place-items-center content-center gap-2 rounded-lg border border-slate-edge border-dashed p-4 text-center text-body text-ink-muted has-focus-visible:outline-2 has-focus-visible:outline-ink has-focus-visible:outline-offset-2",
        over && "bg-canvas text-ink",
      )}
    >
      <FileUp aria-hidden className="size-6" />
      {label}
      <span className="text-body-strong text-ink underline underline-offset-4">{action}</span>
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(event) => {
          take(event.target.files);
          // The same file can be chosen again after an error.
          event.target.value = "";
        }}
      />
    </label>
  );
}
