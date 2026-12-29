import { useEffect, useState } from "react";

const DIRECTION_THRESHOLD = 24;

/**
 * True while the page is being scrolled down, false again as soon as it goes up.
 * It never hides above `offset`, where the bar's own space would be left blank.
 */
export function useHideOnScroll(offset = 120) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    let isHidden = false;
    let turningPoint = window.scrollY;

    const onScroll = () => {
      // iOS bounces past both ends, and that bounce is not a change of direction.
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(window.scrollY, maxScroll));

      turningPoint = isHidden ? Math.max(turningPoint, y) : Math.min(turningPoint, y);
      const next =
        y > offset &&
        (isHidden ? turningPoint - y < DIRECTION_THRESHOLD : y - turningPoint > DIRECTION_THRESHOLD);

      if (next === isHidden) return;
      isHidden = next;
      turningPoint = y;
      setHidden(next);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [offset]);

  return hidden;
}
