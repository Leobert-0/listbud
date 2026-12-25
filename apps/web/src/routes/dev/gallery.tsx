import { createFileRoute } from "@tanstack/react-router";
import { requireDevScreens } from "@/lib/requireDevScreens";
import { GalleryScreen } from "@/screens/dev-gallery/GalleryScreen";

export const Route = createFileRoute("/dev/gallery")({
  beforeLoad: requireDevScreens,
  component: GalleryScreen,
});
