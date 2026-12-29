import type { ReactNode } from "react";

import { useHideOnScroll } from "@/hooks/use-hide-on-scroll";
import { cn } from "@/lib/utils";

/** Search bar pinned under the navbar that slides away while scrolling down. */
export function HidingBar({ children }: { children: ReactNode }) {
  const hidden = useHideOnScroll();

  return (
    <div
      inert={hidden}
      className={cn(
        "sticky top-16 z-30 border-b border-border/40 bg-background/95 px-4 py-3 backdrop-blur-xl transition duration-200 motion-reduce:transition-none",
        hidden && "-translate-y-full opacity-0",
      )}
    >
      {children}
    </div>
  );
}
