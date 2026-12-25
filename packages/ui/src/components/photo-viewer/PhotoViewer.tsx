import { type MouseEvent, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";

/** What the Zoom button and a double tap do. */
export const PHOTO_ZOOM = 2.5;
const MOST_ZOOM = 5;

type Props = {
  src: string;
  alt: string;
  rotateDeg?: 0 | 90 | 180 | 270;
  /** 1 shows the whole photo. */
  zoom: number;
  onZoomChange: (zoom: number) => void;
  /** The file is not a photo. */
  onError?: () => void;
};

type Size = { width: number; height: number };
/** A place on the photo from 0 to 1, and where on the screen it has to stay while the photo grows. */
type Anchor = { across: number; down: number; x: number; y: number };

/** Pinch, double tap or the Zoom button. A photo that is larger than its place scrolls, with a finger or the arrow keys. */
export function PhotoViewer({ src, alt, rotateDeg = 0, zoom, onZoomChange, onError }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const anchor = useRef<Anchor | null>(null);
  const [photo, setPhoto] = useState<Size | null>(null);
  const [room, setRoom] = useState<Size>({ width: 0, height: 0 });

  const sideways = rotateDeg === 90 || rotateDeg === 270;
  const [photoWidth, photoHeight] = photo ? [photo.width, photo.height] : [1, 1];
  const [acrossPx, downPx] = sideways ? [photoHeight, photoWidth] : [photoWidth, photoHeight];
  // A small photo is not blown up.
  const scale = Math.min(room.width / acrossPx, room.height / downPx, 1) * zoom;
  const shown = { width: acrossPx * scale, height: downPx * scale };

  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setRoom({ width: element.offsetWidth, height: element.offsetHeight }));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new zoom moves the photo, not a new size of the window
  useLayoutEffect(() => {
    const element = frame.current;
    if (!element) return;
    const middle = { across: 0.5, down: 0.5, x: room.width / 2, y: room.height / 2 };
    const { across, down, x, y } = anchor.current ?? middle;
    anchor.current = null;
    element.scrollLeft = across * shown.width - x;
    element.scrollTop = down * shown.height - y;
  }, [zoom]);

  const zoomAt = (next: number, clientX: number, clientY: number) => {
    const element = frame.current;
    if (!element) return;
    const place = element.getBoundingClientRect();
    const [x, y] = [clientX - place.left, clientY - place.top];
    const along = (scrolled: number, at: number, full: number, space: number) =>
      Math.min(Math.max((scrolled + at - Math.max((space - full) / 2, 0)) / full, 0), 1);
    anchor.current = {
      across: along(element.scrollLeft, x, shown.width, room.width),
      down: along(element.scrollTop, y, shown.height, room.height),
      x,
      y,
    };
    onZoomChange(Math.min(Math.max(next, 1), MOST_ZOOM));
  };
  usePinch(frame, zoom, zoomAt);

  const onClick = ({ detail, clientX, clientY }: MouseEvent) => {
    if (detail === 2) zoomAt(zoom > 1 ? 1 : PHOTO_ZOOM, clientX, clientY);
  };

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: a double tap is a shortcut for the Zoom button
    // biome-ignore lint/a11y/useKeyWithClickEvents: the same
    <div
      ref={frame}
      onClick={onClick}
      // The arrow keys move a zoomed photo.
      tabIndex={zoom > 1 ? 0 : undefined}
      className="flex size-full touch-pan-x touch-pan-y overflow-auto overscroll-contain"
    >
      <div className="relative m-auto shrink-0" style={shown}>
        <img
          src={src}
          alt={alt}
          draggable={false}
          onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) =>
            setPhoto({ width: naturalWidth, height: naturalHeight })
          }
          onError={onError}
          className="absolute top-1/2 left-1/2 max-w-none rounded-lg"
          style={{
            width: photoWidth * scale,
            height: photoHeight * scale,
            transform: `translate(-50%, -50%) rotate(${rotateDeg}deg)`,
          }}
        />
      </div>
    </div>
  );
}

/** React listens to touches in a way that cannot stop the scrolling, so this listens itself. */
function usePinch(
  frame: { current: HTMLElement | null },
  zoom: number,
  zoomAt: (next: number, clientX: number, clientY: number) => void,
): void {
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const onStart = useEffectEvent((event: TouchEvent) => {
    const fingers = fingersOf(event);
    pinch.current = fingers && { distance: fingers.distance, zoom };
  });
  const onMove = useEffectEvent((event: TouchEvent) => {
    const fingers = fingersOf(event);
    if (!fingers || !pinch.current) return;
    event.preventDefault();
    zoomAt((pinch.current.zoom * fingers.distance) / pinch.current.distance, fingers.x, fingers.y);
  });

  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const listening = new AbortController();
    const { signal } = listening;
    element.addEventListener("touchstart", (event) => onStart(event), { signal, passive: true });
    element.addEventListener("touchmove", (event) => onMove(event), { signal, passive: false });
    return () => listening.abort();
  }, [frame]);
}

function fingersOf({ touches: [first, second] }: TouchEvent): { distance: number; x: number; y: number } | null {
  if (!first || !second) return null;
  return {
    distance: Math.max(Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY), 1),
    x: (first.clientX + second.clientX) / 2,
    y: (first.clientY + second.clientY) / 2,
  };
}
