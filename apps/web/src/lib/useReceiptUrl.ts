import { useEffect, useState } from "react";
import { useReceiptFiles } from "@/providers/DataProvider";

/** Undefined while loading, null when the photo is not on this device. */
export function useReceiptUrl(id: string): string | null | undefined {
  const files = useReceiptFiles();
  const [found, setFound] = useState<{ id: string; url: string | null }>();

  useEffect(() => {
    let isShown = true;
    let opened: string | null = null;
    const forget = () => {
      if (opened?.startsWith("blob:")) URL.revokeObjectURL(opened);
    };
    void files.url(id).then((result) => {
      opened = result.ok ? result.data : null;
      if (isShown) setFound({ id, url: opened });
      else forget();
    });
    return () => {
      isShown = false;
      forget();
    };
  }, [files, id]);

  return found?.id === id ? found.url : undefined;
}
