import { CircleCheck, TriangleAlert } from "lucide-react";
import { Toaster as SonnerToaster } from "sonner";

/** The time that Undo stays on the screen. A touch or a pointer on the toast stops the clock. */
const TOAST_MS = 5000;

type Props = {
  /** The translated name of the toast area, for screen readers. */
  label: string;
  /** A CSS length from the bottom of the screen, to stay clear of the tab bar and the Add button. */
  bottom?: string;
};

/** Once per app. Show a toast with toast() or toast.error(). */
export function Toaster({ label, bottom = "calc(var(--safe-bottom) + 16px)" }: Props) {
  return (
    <SonnerToaster
      // The other label adds the name of a key, in English.
      customAriaLabel={label}
      position="bottom-center"
      offset={{ bottom }}
      mobileOffset={{ bottom, left: 16, right: 16 }}
      visibleToasts={1}
      icons={{
        success: <CircleCheck aria-hidden className="size-5 text-primary-glow" />,
        error: <TriangleAlert aria-hidden className="size-5 text-badge-coral" />,
      }}
      toastOptions={{
        unstyled: true,
        duration: TOAST_MS,
        classNames: {
          toast:
            "z-toast on-dark flex font-sans min-h-14 w-full items-center gap-3 rounded-lg bg-navy px-4 py-1 text-body text-on-dark shadow-float",
          content: "min-w-0 flex-1 py-2",
          actionButton: "min-h-12 shrink-0 px-2 text-button-sm text-primary-glow underline-offset-4 hover:underline",
        },
      }}
    />
  );
}
