import { TriangleAlert } from "lucide-react";
import { type ReactNode, useId } from "react";
import { useTranslation } from "react-i18next";
import { Label } from "../../primitives/label";

type ControlProps = { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined };

type Props = {
  label: string;
  optional?: boolean;
  /** Where a heading says it already, such as in a table. Screen readers still read the label. */
  hideLabel?: boolean;
  helper?: string | undefined;
  /** Already translated. It says what to do. */
  error?: string | undefined;
  /** Spread the given props on the control, so that screen readers read the label and the error with it. */
  children: (control: ControlProps) => ReactNode;
};

export function Field({ label, optional = false, hideLabel = false, helper, error, children }: Props) {
  const { t } = useTranslation("common");
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div>
      <Label
        htmlFor={id}
        {...(hideLabel && { className: "sr-only" })}
        {...(optional ? { optional: t("optional") } : {})}
      >
        {label}
      </Label>
      {children({
        id,
        "aria-invalid": Boolean(error),
        "aria-describedby": error || helper ? messageId : undefined,
      })}
      <FieldMessage id={messageId} helper={helper} error={error} />
    </div>
  );
}

type MessageProps = { id: string; helper?: string | undefined; error?: string | undefined };

/** The error takes the place of the helper. */
export function FieldMessage({ id, helper, error }: MessageProps) {
  if (error) {
    return (
      <p id={id} className="mt-1 flex items-center gap-1 text-caption text-danger">
        <TriangleAlert aria-hidden className="size-4 shrink-0" />
        {error}
      </p>
    );
  }
  return helper ? (
    <p id={id} className="mt-1 text-caption text-mute">
      {helper}
    </p>
  ) : null;
}
