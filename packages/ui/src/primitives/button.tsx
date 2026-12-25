import { cn } from "@listbud/ui/lib/cn";
import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";
import { type ComponentProps, type ReactNode, useEffect, useState } from "react";

/** Saving to the device is quick. A loader that flashes for a moment looks like a fault. */
const LOADER_DELAY_MS = 300;

const iconButton =
  "grid size-12 shrink-0 place-items-center rounded-full transition-transform duration-fast active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-6";

export const buttonVariants = cva("[&_svg]:shrink-0", {
  variants: {
    variant: {
      primary: "hl-button-primary",
      "primary-on-dark": "hl-button-primary-on-dark",
      slate: "hl-button-slate",
      "slate-on-dark": "hl-button-slate-on-dark",
      danger: "hl-button-danger",
      link: "inline-flex min-h-12 min-w-12 items-center gap-2 text-button text-ink-muted underline-offset-4 hover:underline active:text-ink disabled:pointer-events-none disabled:opacity-40",
      icon: `${iconButton} text-ink hover:bg-hairline`,
      "icon-on-dark": `${iconButton} text-on-dark hover:bg-slate`,
    },
    size: {
      default: "",
      sm: "",
    },
  },
  compoundVariants: [
    {
      variant: ["primary", "primary-on-dark", "slate", "slate-on-dark", "danger"],
      size: "sm",
      className: "px-4 text-button-sm",
    },
    { variant: "link", size: "sm", className: "text-button-sm" },
  ],
  defaultVariants: { size: "default" },
});

type Variant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>;
type IconVariant = Extract<Variant, `icon${string}`>;

type Shared = Omit<ComponentProps<"button">, "aria-label"> & {
  size?: "default" | "sm";
  /** The button keeps its label and its focus, and ignores presses. */
  loading?: boolean;
  /** Gives the look to its one child, such as a router link. */
  asChild?: boolean;
};
/** No default variant: a screen has one mint button, so choosing it is always a decision. */
type LabelButton = { variant: Exclude<Variant, IconVariant>; icon?: ReactNode; "aria-label"?: string };
type IconButton = { variant: IconVariant; icon?: never; "aria-label": string };

export type ButtonProps = Shared & (LabelButton | IconButton);

export function Button({
  variant,
  size = "default",
  icon,
  loading = false,
  asChild = false,
  type = "button",
  className,
  onClick,
  onMouseDown,
  children,
  ...props
}: ButtonProps) {
  const showLoader = useLoader(loading);
  const Root = asChild ? Slot.Root : "button";
  const loader = <LoaderCircle aria-hidden className="size-5 animate-spin" />;
  const replacesChildren = showLoader && (variant === "icon" || variant === "icon-on-dark");

  return (
    <Root
      {...props}
      {...(asChild ? {} : { type })}
      aria-busy={loading || undefined}
      aria-disabled={loading || props["aria-disabled"]}
      onClick={(event) => {
        if (loading) event.preventDefault();
        else onClick?.(event);
      }}
      onMouseDown={(event) => {
        onMouseDown?.(event);
        // The field keeps the focus until the click. Its error would otherwise appear first and move this button away.
        if (type === "submit") event.preventDefault();
      }}
      className={cn(buttonVariants({ variant, size }), className)}
    >
      {showLoader && !replacesChildren ? loader : icon}
      <Slot.Slottable>{replacesChildren ? loader : children}</Slot.Slottable>
    </Root>
  );
}

function useLoader(loading: boolean): boolean {
  const [waitedLongEnough, setWaitedLongEnough] = useState(false);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setWaitedLongEnough(true), LOADER_DELAY_MS);
    return () => {
      clearTimeout(timer);
      setWaitedLongEnough(false);
    };
  }, [loading]);

  return loading && waitedLongEnough;
}
