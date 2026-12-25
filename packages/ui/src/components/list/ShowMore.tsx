import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "../../primitives/button";

/** The next part is there before the person reaches the end. */
const AHEAD = "1000px";

/** Below a long list. It shows the next part by itself while scrolling, and is a real button for everyone else. */
export function ShowMore({ onShow }: { onShow: () => void }) {
  const { t } = useTranslation("common");
  const place = useRef<HTMLDivElement>(null);
  const show = useRef(onShow);
  useEffect(() => {
    show.current = onShow;
  });
  useEffect(() => {
    if (!place.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(([entry]) => entry?.isIntersecting && show.current(), {
      rootMargin: AHEAD,
    });
    observer.observe(place.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={place} className="grid justify-items-center">
      <Button variant="link" onClick={onShow}>
        {t("action.showMore")}
      </Button>
    </div>
  );
}
