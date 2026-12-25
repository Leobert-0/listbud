import { createFileRoute } from "@tanstack/react-router";
import { requireDevScreens } from "@/lib/requireDevScreens";
import { DeviceCheckScreen } from "@/screens/dev-device/DeviceCheckScreen";

export const Route = createFileRoute("/dev/device")({
  beforeLoad: requireDevScreens,
  component: DeviceCheckScreen,
});
