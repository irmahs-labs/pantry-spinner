import { useEffect, useRef } from "react";

/**
 * Cute Matcha's rule 24: marks a row that scrolls sideways with
 * `data-scrolls`, so `.edge-mask` fades its edges; a row that fits is left
 * alone. Give the returned ref to the scrolling element.
 */
export const useEdgeMask = <T extends HTMLElement>() => {
  const ref = useRef<T>(null);

  useEffect(() => {
    const row = ref.current;

    if (!row) {
      return;
    }

    const update = () =>
      row.toggleAttribute(
        "data-scrolls",
        row.scrollWidth > row.clientWidth + 1
      );

    update();

    // Older browsers and the tests' DOM have no ResizeObserver
    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(update);
    observer.observe(row);

    for (const child of row.children) {
      observer.observe(child);
    }

    return () => observer.disconnect();
  }, []);

  return ref;
};
