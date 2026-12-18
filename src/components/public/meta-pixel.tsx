"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/**
 * Fires a Meta Pixel PageView on every route change after the first.
 *
 * The base snippet tracks one PageView when it loads. This site navigates
 * client-side, so without this a visitor who browses five pages is still
 * reported as a single view — which quietly understates every campaign the
 * pixel is meant to measure.
 *
 * The first view is skipped because the snippet has already sent it; firing
 * again here would double-count every landing.
 */
export function MetaPixelRouteEvents() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const firstRender = useRef(true);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
    // Absent if the script was blocked, which is common and not an error.
    if (typeof fbq === "function") fbq("track", "PageView");
  }, [pathname, searchParams]);

  return null;
}
