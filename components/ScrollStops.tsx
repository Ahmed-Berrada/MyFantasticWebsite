"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Scrollable regions (`.scroll-x`) render focusable, the safe default without script, so a keyboard user can
 * scroll them. Once the page runs, a region stays a tab stop only while its content overflows.
 */
export default function ScrollStops() {
  const path = usePathname();
  useEffect(() => {
    const regions = [...document.querySelectorAll<HTMLElement>(".scroll-x")];
    const sync = (el: HTMLElement) => {
      if (el.scrollWidth > el.clientWidth + 1) el.setAttribute("tabindex", "0");
      else el.removeAttribute("tabindex");
    };
    const ro = new ResizeObserver((entries) => {
      for (const e of entries) {
        const el = (e.target as HTMLElement).closest<HTMLElement>(".scroll-x");
        if (el) sync(el);
      }
    });
    for (const el of regions) {
      sync(el);
      ro.observe(el);
      if (el.firstElementChild) ro.observe(el.firstElementChild);
    }
    return () => ro.disconnect();
  }, [path]);
  return null;
}
