import { cn } from "@listbud/ui/lib/cn";
import type { ComponentProps } from "react";
import { Drawer as DrawerPrimitive } from "vaul";

/** Focus moves into the sheet when it opens. vaul leaves it outside unless told. */
export function Drawer({ autoFocus = true, ...props }: ComponentProps<typeof DrawerPrimitive.Root>) {
  return <DrawerPrimitive.Root autoFocus={autoFocus} {...props} />;
}

export const DrawerTrigger = DrawerPrimitive.Trigger;
export const DrawerClose = DrawerPrimitive.Close;

type ContentProps = ComponentProps<typeof DrawerPrimitive.Content> & {
  /** "content" is as tall as what it holds, up to three quarters of the screen. */
  height?: "content" | "full";
};

/** A bottom sheet. Every sheet has a DrawerTitle. Long content goes in a DrawerBody, which scrolls. */
export function DrawerContent({ height = "content", className, children, ...props }: ContentProps) {
  return (
    <DrawerPrimitive.Portal>
      <DrawerPrimitive.Overlay className="fixed inset-0 z-sheet bg-navy/60" />
      <DrawerPrimitive.Content
        {...props}
        className={cn(
          "fixed inset-x-0 bottom-0 z-sheet mx-auto flex max-w-phone flex-col rounded-t-lg bg-surface p-4 pb-[calc(var(--safe-bottom)+16px)] shadow-float",
          // The edges give a full sheet its height. vaul writes one too, and after the keyboard it can be the wrong one.
          height === "full" ? "top-[calc(var(--safe-top)+16px)] h-auto!" : "max-h-3/4",
          className,
        )}
      >
        <div aria-hidden className="mx-auto mb-4 h-1 w-10 shrink-0 rounded-full bg-hairline" />
        {children}
      </DrawerPrimitive.Content>
    </DrawerPrimitive.Portal>
  );
}

export function DrawerTitle({ className, ...props }: ComponentProps<typeof DrawerPrimitive.Title>) {
  return <DrawerPrimitive.Title {...props} className={cn("mb-3 shrink-0 text-heading-md text-ink", className)} />;
}

export function DrawerDescription({ className, ...props }: ComponentProps<typeof DrawerPrimitive.Description>) {
  return <DrawerPrimitive.Description {...props} className={cn("mb-3 text-body text-ink-muted", className)} />;
}

export function DrawerBody({ className, onFocus, ...props }: ComponentProps<"div">) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: only listens to the focus of what is inside
    <div
      {...props}
      onFocus={(event) => {
        onFocus?.(event);
        // From the last row the Tab key goes to the first one, and Radix does not scroll to it. jsdom cannot scroll.
        if (event.target.matches("button:focus-visible")) event.target.scrollIntoView?.({ block: "nearest" });
      }}
      className={cn("-mx-4 min-h-0 flex-1 overflow-y-auto px-4", className)}
    />
  );
}
