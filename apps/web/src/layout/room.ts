import { createContext, type RefObject, useContext, useLayoutEffect, useState } from "react";

/** The width of the list in the wide layout, in rem, so that larger text needs more of it. 0 on a phone. */
export const RoomContext = createContext(0);
export const useRoom = (): number => useContext(RoomContext);

/** From here on a list is a table. Below it, it has the rows of a phone. */
export const TABLE_ROOM = 36;

/** A page without a layout, such as a test, has room for everything. */
const PLENTY = 80;

/** Measures an element. It is measured again at once for another `layout`, which is null while it is not there. */
export function useMeasuredRoom(ref: RefObject<HTMLElement | null>, layout: string | null): number {
  const [room, setRoom] = useState(PLENTY);
  useLayoutEffect(() => {
    const element = ref.current;
    if (layout === null || !element) return;
    const measure = () => {
      const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      setRoom(element.clientWidth === 0 ? PLENTY : Math.floor(element.clientWidth / rem));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, layout]);
  return room;
}
