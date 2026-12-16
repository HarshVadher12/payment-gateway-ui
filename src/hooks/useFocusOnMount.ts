import { useEffect, useRef } from "react";

/**
 * Returns a ref that receives focus when the component mounts.
 * Used on status headings so keyboard and screen reader users land on the
 * new result instead of losing their place when the screen changes.
 */
export function useFocusOnMount<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return ref;
}
