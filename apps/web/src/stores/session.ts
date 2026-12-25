import type { Member } from "@listbud/domain";
import { create } from "zustand";

type Session = {
  signedIn: boolean;
  setSignedIn: (signedIn: boolean) => void;
  /** In sample mode there is no sign-in, so the person using the app is the sample member with this role. */
  sampleRole: Member["role"];
  setSampleRole: (role: Member["role"]) => void;
};

/** Not saved: it starts again with the app. Item 47 adds the signed-in person. */
export const useSession = create<Session>()((set) => ({
  signedIn: false,
  setSignedIn: (signedIn) => set({ signedIn }),
  sampleRole: "owner",
  setSampleRole: (sampleRole) => set({ sampleRole }),
}));
