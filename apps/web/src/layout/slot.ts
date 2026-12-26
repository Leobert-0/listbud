import { createContext, useContext } from "react";

/** What a StackShell is inside of: the whole screen of a phone, or a part of the wide layout. */
export type Slot = "screen" | "record" | "form" | "page" | "top-page";
export const SlotContext = createContext<Slot>("screen");
export const useSlot = (): Slot => useContext(SlotContext);
