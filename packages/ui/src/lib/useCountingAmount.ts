import type { Centavos } from "@listbud/domain";
import { animate } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { instant, transition } from "./motion";
import { useReducedMotion } from "./useReducedMotion";

/**
 * Counts from the last amount to a new one. The first amount shows at once.
 * Every step is in whole centavos. The result is for the eye only: give screen readers the real amount.
 */
export function useCountingAmount(amount: Centavos): Centavos {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(amount);
  const latest = useRef(amount);

  useEffect(() => {
    if (latest.current === amount) return;
    const controls = animate(latest.current, amount, {
      ...(reduced ? instant : transition.slow),
      onUpdate: (value) => {
        latest.current = Math.round(value);
        setShown(latest.current);
      },
    });
    return () => controls.stop();
  }, [amount, reduced]);

  return reduced ? amount : shown;
}
