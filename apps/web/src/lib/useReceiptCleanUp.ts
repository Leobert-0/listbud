import { useEffect } from "react";
import { useReceiptFiles, useRepositories } from "@/providers/DataProvider";
import { useDevice } from "@/providers/DeviceProvider";
import { deleteLeftOverFiles } from "./receiptFiles";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

/** Once, when the app starts. */
export function useReceiptCleanUp(): void {
  const files = useReceiptFiles();
  const { camera } = useDevice();
  const { receipts } = useRepositories();
  useEffect(() => {
    void deleteLeftOverFiles({ files, receipts }, new Date());
    // A photo from today may still be waiting on the review screen.
    void camera.discardForgotten(new Date(Date.now() - ONE_DAY_MS));
  }, [camera, files, receipts]);
}
