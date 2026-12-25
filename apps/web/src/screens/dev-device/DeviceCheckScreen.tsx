import type { NetworkState, PickedImage } from "@homeledger/device";
import type { AppError, Result } from "@homeledger/domain";
import { useEffect, useState } from "react";
import { useDevice, useRestoredPhoto } from "@/providers/DeviceProvider";
import { CheckRow } from "./CheckRow";
import { PhotoPreview } from "./PhotoPreview";

const TEST_FILE_ID = "device-check";
const NOTIFICATION_DELAY_MS = 10_000;

type Check = "take" | "choose" | "file" | "notification" | "network";

const describeError = (error: AppError): string =>
  error.code === "cancelled" ? "Closed without a photo" : `Failed: ${error.code} ${error.context}`;

const describePhoto = (photo: Result<PickedImage>): string =>
  photo.ok ? `Got ${Math.round(photo.data.blob.size / 1024)} KB, ${photo.data.blob.type}` : describeError(photo.error);

const describeNetwork = ({ connected, connection }: NetworkState): string =>
  connected ? `Connected (${connection})` : "Not connected";

/** Temporary, for developers only, so its text is not translated. Item 04 in build-plan.md says what it must prove. */
export function DeviceCheckScreen() {
  const device = useDevice();
  const restoredPhoto = useRestoredPhoto();
  const [results, setResults] = useState<Partial<Record<Check, string>>>({});
  const [photo, setPhoto] = useState<Blob | null>(null);
  const shownPhoto = photo ?? (restoredPhoto?.ok ? restoredPhoto.data.blob : null);

  const report = (check: Check, text: string) => setResults((previous) => ({ ...previous, [check]: text }));

  useEffect(
    () =>
      device.network.onChange((state) => setResults((previous) => ({ ...previous, network: describeNetwork(state) }))),
    [device],
  );

  async function runPhoto(check: "take" | "choose") {
    const result = await device.camera[check]();
    report(check, describePhoto(result));
    if (result.ok) setPhoto(result.data.blob);
  }

  async function runFile() {
    const text = `Written at ${performance.now()}`;
    const written = await device.files.put(TEST_FILE_ID, new Blob([text], { type: "text/plain" }));
    if (!written.ok) return report("file", describeError(written.error));
    const url = await device.files.url(TEST_FILE_ID);
    if (!url.ok) return report("file", describeError(url.error));
    const readBack = await (await fetch(url.data)).text();
    if (url.data.startsWith("blob:")) URL.revokeObjectURL(url.data);
    await device.files.delete(TEST_FILE_ID);
    const gone = await device.files.url(TEST_FILE_ID);
    if (readBack !== text) return report("file", "Failed: the file came back different");
    report(
      "file",
      gone.ok ? "Failed: the file is still there after deleting it" : "Written, read back the same, deleted",
    );
  }

  async function runNotification() {
    const allowed = await device.notifications.canNotify();
    if (!allowed.ok) return report("notification", describeError(allowed.error));
    if (!allowed.data) return report("notification", "Notifications are off or not available here");
    const fireAt = new Date(Date.now() + NOTIFICATION_DELAY_MS);
    const scheduled = await device.notifications.replaceScheduled([
      {
        id: 1,
        title: "HomeLedger device check",
        body: "The notification works.",
        fireAt,
        billPeriodId: "device-check",
      },
    ]);
    if (!scheduled.ok) return report("notification", describeError(scheduled.error));
    report(
      "notification",
      device.kind === "mock"
        ? "Scheduled in the mock. Nothing will appear"
        : "Scheduled. Lock the phone now. Android may show it a little later than 10 seconds",
    );
  }

  async function runNetwork() {
    const state = await device.network.current();
    report("network", state.ok ? describeNetwork(state.data) : describeError(state.error));
  }

  return (
    <main className="mx-auto grid min-h-dvh max-w-phone content-start gap-4 bg-canvas p-4 pt-[calc(env(safe-area-inset-top)+16px)] text-ink">
      <h1 className="text-heading-lg">Device check</h1>
      <p className="text-body text-ink-muted">Adapters in use: {device.kind}</p>
      {restoredPhoto && (
        <p role="status" className="text-body text-ink">
          A photo came back after Android closed the app. {describePhoto(restoredPhoto)}
        </p>
      )}
      <ul className="divide-y divide-hairline overflow-hidden rounded-lg bg-surface">
        <CheckRow title="Camera" action="Take a photo" result={results.take} onRun={() => void runPhoto("take")} />
        <CheckRow
          title="Photo picker"
          action="Choose a photo"
          result={results.choose}
          onRun={() => void runPhoto("choose")}
        />
        <CheckRow title="Files" action="Write and read a file" result={results.file} onRun={() => void runFile()} />
        <CheckRow
          title="Notification"
          action="Show one in 10 seconds"
          result={results.notification}
          onRun={() => void runNotification()}
        />
        <CheckRow
          title="Network"
          action="Show the network state"
          result={results.network}
          onRun={() => void runNetwork()}
        />
      </ul>
      {shownPhoto && <PhotoPreview photo={shownPhoto} />}
    </main>
  );
}
