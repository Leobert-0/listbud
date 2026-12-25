import { cn } from "@listbud/ui/lib/cn";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

type ContentProps = ComponentProps<typeof DialogPrimitive.Content> & {
  /** "danger" is for something that cannot be undone. A tap outside does not close it, and no button has the focus. */
  tone?: "default" | "danger";
};

/** Every dialog has a DialogTitle and a button that cancels. There is no close icon. */
export function DialogContent({
  tone = "default",
  className,
  onInteractOutside,
  onOpenAutoFocus,
  ...props
}: ContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-dialog grid place-items-center overflow-y-auto bg-navy/60 p-4 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in">
        <DialogPrimitive.Content
          {...props}
          {...(tone === "danger" ? { role: "alertdialog" } : {})}
          onOpenAutoFocus={(event) => {
            onOpenAutoFocus?.(event);
            // Otherwise the first button gets the focus, and a stray Enter deletes something.
            if (tone === "danger" && !event.defaultPrevented) {
              event.preventDefault();
              if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
            }
          }}
          onInteractOutside={(event) => {
            onInteractOutside?.(event);
            if (tone === "danger") event.preventDefault();
          }}
          className={cn(
            "grid w-full max-w-sm gap-4 rounded-lg bg-surface p-6 shadow-float outline-none data-[state=closed]:animate-fade-out",
            className,
          )}
        />
      </DialogPrimitive.Overlay>
    </DialogPrimitive.Portal>
  );
}

type FullScreenProps = ComponentProps<typeof DialogPrimitive.Content> & { title: string };

/** A whole screen on top of another one, such as a photo over a form. What is below it stays as it was. */
export function FullScreenContent({ title, className, children, ...props }: FullScreenProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Content
        aria-describedby={undefined}
        {...props}
        className={cn("fixed inset-0 z-dialog bg-navy outline-none", className)}
      >
        <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
        {children}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title {...props} className={cn("text-heading-md text-ink", className)} />;
}

export function DialogDescription({ className, ...props }: ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description {...props} className={cn("text-body text-ink-muted", className)} />;
}

/** The main button first. Stacked, so that a long Filipino label has room. */
export function DialogActions({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cn("mt-2 grid gap-2", className)} />;
}
