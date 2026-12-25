import { type LocalDate, todayInManila } from "@listbud/domain";
import { useEffect, useState } from "react";

const CHECK_MS = 60_000;

/** Today in Manila. It moves on at midnight, and when someone opens an app that slept through it. */
export function useToday(): LocalDate {
  const [today, setToday] = useState(() => todayInManila(new Date()));
  useEffect(() => {
    const check = () => setToday(todayInManila(new Date()));
    const timer = setInterval(check, CHECK_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return today;
}
