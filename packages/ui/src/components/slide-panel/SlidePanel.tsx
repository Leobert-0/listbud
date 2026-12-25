import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { instant, transition } from "../../lib/motion";
import { useReducedMotion } from "../../lib/useReducedMotion";

type Props = {
  open: boolean;
  /** The translated name of the panel. */
  label: string;
  children: ReactNode;
};

/** Movement for the side panel on wide screens. The page beside it stays usable, so it is not a dialog. */
export function SlidePanel({ open, label, children }: Props) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.aside
          aria-label={label}
          className="h-full w-full bg-surface"
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={reduced ? instant : transition.slow}
        >
          {children}
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
