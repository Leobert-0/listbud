/** A file that the person chooses, such as a backup. Photos come through the camera adapter. */
export type DocumentAdapter = {
  /** Null when the person closes the list without choosing. `accept` is a hint: any file can come back. */
  open(accept: string): Promise<File | null>;
};

/** A file input works in every browser and in the Android WebView, so there is no native adapter. */
export const fileInput: DocumentAdapter = {
  open: (accept) =>
    new Promise((resolve) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = accept;
      input.addEventListener("change", () => resolve(input.files?.[0] ?? null));
      input.addEventListener("cancel", () => resolve(null));
      input.click();
    }),
};
