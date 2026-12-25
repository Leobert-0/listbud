import { AnimatePresence, motion } from "motion/react";
import type { ReactNode } from "react";
import { instant, transition } from "../../lib/motion";
import { useReducedMotion } from "../../lib/useReducedMotion";

type Props = {
  /** What the content stands for, such as a status. A new id fades the old content out and the new in. */
  id: string;
  children: ReactNode;
};

/** Nothing moves when a screen loads: only a change is shown. */
export function Swap({ id, children }: Props) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence initial={false} mode="wait">
      <motion.span
        key={id}
        className="inline-flex"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={reduced ? instant : transition.fast}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}
