import { type ClassValue, clsx } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Without this, tailwind-merge takes text-body for a colour and drops it when text-ink follows.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "heading-xl",
        "heading-lg",
        "heading-md",
        "menu-label",
        "body-lg",
        "body-strong",
        "body",
        "button",
        "button-sm",
        "nav-link",
        "caption",
        "eyebrow",
        "code",
        "micro",
        "badge",
        "status",
        "stat",
        "stat-phone",
        "wordmark",
      ],
      radius: ["xs", "sm", "lg", "full"],
      shadow: ["float"],
    },
  },
});

export const cn = (...inputs: ClassValue[]): string => twMerge(clsx(inputs));
