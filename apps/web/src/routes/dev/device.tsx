import { createFileRoute, notFound } from "@tanstack/react-router";
import { appEnv } from "@/lib/appEnv";
import { DeviceCheckScreen } from "@/screens/dev-device/DeviceCheckScreen";

export const Route = createFileRoute("/dev/device")({
  beforeLoad: () => {
    if (!appEnv.showDevScreens) throw notFound();
  },
  component: DeviceCheckScreen,
});
