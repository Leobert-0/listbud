import { cn } from "@listbud/ui/lib/cn";
import { DropdownMenu as MenuPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

export const DropdownMenu = MenuPrimitive.Root;
export const DropdownMenuTrigger = MenuPrimitive.Trigger;

export function DropdownMenuContent({ className, ...props }: ComponentProps<typeof MenuPrimitive.Content>) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Content
        align="end"
        sideOffset={4}
        collisionPadding={16}
        {...props}
        className={cn("z-dialog min-w-48 rounded-sm bg-surface p-1 shadow-float outline-none", className)}
      />
    </MenuPrimitive.Portal>
  );
}

type ItemProps = ComponentProps<typeof MenuPrimitive.Item> & { tone?: "default" | "danger" };

export function DropdownMenuItem({ tone = "default", className, ...props }: ItemProps) {
  return (
    <MenuPrimitive.Item
      {...props}
      className={cn(
        "flex min-h-12 cursor-default select-none items-center gap-3 rounded-xs px-3 py-2 text-body outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-40 [&_svg]:size-5 [&_svg]:shrink-0",
        tone === "danger"
          ? "text-danger data-[highlighted]:bg-danger-pale"
          : "text-ink data-[highlighted]:bg-canvas [&_svg]:text-ink-muted",
        className,
      )}
    />
  );
}

export function DropdownMenuSeparator({ className, ...props }: ComponentProps<typeof MenuPrimitive.Separator>) {
  return <MenuPrimitive.Separator {...props} className={cn("-mx-1 my-1 h-px bg-hairline", className)} />;
}
